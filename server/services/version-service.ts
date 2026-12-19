import { and, desc, eq } from "drizzle-orm";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import {
  accounts,
  projectFiles,
  projects,
  projectVersions,
  type ProjectVersionDiffEntry,
  type ProjectVersionSnapshotFile,
} from "@/server/db/schema";
import {
  putPrivateProjectFile,
  readPrivateProjectFile,
} from "@/server/storage/project-storage";

export interface DiffLine {
  type: "context" | "added" | "removed";
  content: string;
}

export function computeLineDiff(before: string, after: string): DiffLine[] {
  const a = before.split("\n");
  const b = after.split("\n");
  const result: DiffLine[] = [];
  let i = 0;
  let j = 0;

  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      result.push({ type: "context", content: a[i]! });
      i += 1;
      j += 1;
    } else if (j < b.length && (i >= a.length || !a.slice(i, i + 4).includes(b[j]!))) {
      result.push({ type: "added", content: b[j]! });
      j += 1;
    } else {
      result.push({ type: "removed", content: a[i]! });
      i += 1;
    }
  }
  return result.slice(0, 400);
}

export function summarizeSnapshotDiff(
  prevFiles: ProjectVersionSnapshotFile[],
  nextFiles: ProjectVersionSnapshotFile[],
): ProjectVersionDiffEntry[] {
  const prevMap = new Map(prevFiles.map((f) => [f.path, f]));
  const nextMap = new Map(nextFiles.map((f) => [f.path, f]));
  const entries: ProjectVersionDiffEntry[] = [];

  for (const [path, nextFile] of nextMap) {
    const prev = prevMap.get(path);
    if (!prev) {
      entries.push({
        path,
        change: "added",
        linesAdded: nextFile.content.split("\n").length,
        linesRemoved: 0,
      });
    } else if (prev.sha256 !== nextFile.sha256) {
      const diff = computeLineDiff(prev.content, nextFile.content);
      entries.push({
        path,
        change: "modified",
        linesAdded: diff.filter((d) => d.type === "added").length,
        linesRemoved: diff.filter((d) => d.type === "removed").length,
      });
    }
  }

  for (const [path, prev] of prevMap) {
    if (!nextMap.has(path)) {
      entries.push({
        path,
        change: "deleted",
        linesAdded: 0,
        linesRemoved: prev.content.split("\n").length,
      });
    }
  }

  return entries.sort((a, b) => a.path.localeCompare(b.path));
}

export async function createProjectVersionSnapshot(params: {
  userId: string;
  projectId: string;
  commitMessage: string;
  branchName?: string;
  authorAgent?: string;
  gitCommitSha?: string;
}) {
  const db = getDb();
  const [files, existingVersions] = await Promise.all([
    db
      .select()
      .from(projectFiles)
      .where(
        and(
          eq(projectFiles.projectId, params.projectId),
          eq(projectFiles.userId, params.userId),
        ),
      ),
    db
      .select()
      .from(projectVersions)
      .where(eq(projectVersions.projectId, params.projectId))
      .orderBy(desc(projectVersions.versionNumber))
      .limit(1),
  ]);

  const snapshotFiles: ProjectVersionSnapshotFile[] = [];
  for (const f of files) {
    if (f.path.endsWith(".gitkeep")) continue;
    const content =
      f.contentText ?? (await readPrivateProjectFile(f.storageKey)) ?? "";
    snapshotFiles.push({
      path: f.path,
      sha256: f.sha256,
      sizeBytes: f.sizeBytes,
      content,
    });
  }

  const prevVersion = existingVersions[0];
  const nextVersionNum = (prevVersion?.versionNumber ?? 0) + 1;
  const diffSummary = summarizeSnapshotDiff(
    prevVersion?.filesSnapshotJson ?? [],
    snapshotFiles,
  );

  const [created] = await db
    .insert(projectVersions)
    .values({
      projectId: params.projectId,
      userId: params.userId,
      versionNumber: nextVersionNum,
      commitMessage: params.commitMessage,
      branchName: params.branchName ?? "main",
      gitCommitSha: params.gitCommitSha ?? null,
      authorAgent: params.authorAgent ?? "student",
      filesSnapshotJson: snapshotFiles,
      diffSummaryJson: diffSummary,
    })
    .returning();

  return created!;
}

export async function listProjectVersions(userId: string, projectId: string) {
  const db = getDb();
  return db
    .select()
    .from(projectVersions)
    .where(
      and(
        eq(projectVersions.projectId, projectId),
        eq(projectVersions.userId, userId),
      ),
    )
    .orderBy(desc(projectVersions.versionNumber))
    .limit(25);
}

export async function rollbackProjectToVersion(params: {
  userId: string;
  projectId: string;
  versionId: string;
}) {
  const db = getDb();
  const [target] = await db
    .select()
    .from(projectVersions)
    .where(
      and(
        eq(projectVersions.id, params.versionId),
        eq(projectVersions.projectId, params.projectId),
        eq(projectVersions.userId, params.userId),
      ),
    );

  if (!target) {
    throw new AppError("NOT_FOUND", "Target version snapshot not found.", 404);
  }

  const snapshot = target.filesSnapshotJson ?? [];
  for (const file of snapshot) {
    const stored = await putPrivateProjectFile({
      userId: params.userId,
      projectId: params.projectId,
      filePath: file.path,
      content: file.content,
    });
    await db
      .insert(projectFiles)
      .values({
        projectId: params.projectId,
        userId: params.userId,
        path: stored.normalizedPath,
        mimeType: stored.mimeType,
        storageKey: stored.storageKey,
        contentText: file.content,
        sizeBytes: stored.sizeBytes,
        sha256: stored.sha256,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [projectFiles.projectId, projectFiles.path],
        set: {
          mimeType: stored.mimeType,
          storageKey: stored.storageKey,
          contentText: file.content,
          sizeBytes: stored.sizeBytes,
          sha256: stored.sha256,
          updatedAt: new Date(),
        },
      });
  }

  return createProjectVersionSnapshot({
    userId: params.userId,
    projectId: params.projectId,
    commitMessage: `Rollback to v${target.versionNumber}: ${target.commitMessage}`,
    branchName: target.branchName,
    authorAgent: "rollback",
  });
}

async function resolveGithubToken(userId: string): Promise<string | null> {
  const db = getDb();
  const [oauthRow] = await db
    .select({ accessToken: accounts.accessToken })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.providerId, "github")));

  if (oauthRow?.accessToken?.trim()) {
    return oauthRow.accessToken.trim();
  }
  const envToken = getServerEnv().GITHUB_TOKEN?.trim();
  return envToken || null;
}

export async function pushProjectSnapshotToGithub(params: {
  userId: string;
  projectId: string;
  repoName: string;
  branch?: string;
  commitMessage?: string;
  isPrivate?: boolean;
}) {
  const token = await resolveGithubToken(params.userId);
  if (!token) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "GitHub sync requires linking GitHub OAuth or setting server GITHUB_TOKEN.",
      503,
    );
  }

  const cleanRepo = params.repoName.trim().replace(/^\/+|\/+$/g, "");
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "User-Agent": "CampusGrow-ProjectHub",
    "Content-Type": "application/json",
  };

  const userRes = await fetch("https://api.github.com/user", { headers });
  if (!userRes.ok) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `GitHub token verification failed (HTTP ${userRes.status}).`,
      502,
    );
  }
  const ghUser = (await userRes.json()) as { login?: string };
  const owner = cleanRepo.includes("/")
    ? cleanRepo.split("/")[0]!
    : ghUser.login;
  const repoShort = cleanRepo.includes("/")
    ? cleanRepo.split("/")[1]!
    : cleanRepo;

  if (!owner || !repoShort) {
    throw new AppError("BAD_REQUEST", "Invalid GitHub repository name.", 400);
  }

  // Create repository if it does not yet exist
  const repoCheck = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoShort)}`,
    { headers },
  );
  if (repoCheck.status === 404) {
    const createRes = await fetch("https://api.github.com/user/repos", {
      method: "POST",
      headers,
      body: JSON.stringify({
        name: repoShort,
        private: params.isPrivate ?? true,
        auto_init: true,
        description: "Created via CampusGrow Project Hub",
      }),
    });
    if (!createRes.ok) {
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        `Could not create GitHub repository (HTTP ${createRes.status}).`,
        502,
      );
    }
  }

  const db = getDb();
  const files = await db
    .select()
    .from(projectFiles)
    .where(
      and(
        eq(projectFiles.projectId, params.projectId),
        eq(projectFiles.userId, params.userId),
      ),
    );

  const branch = params.branch?.trim() || "main";
  const commitMessage =
    params.commitMessage?.trim() || "Sync workspace from CampusGrow Project Hub";

  let syncedCount = 0;
  let lastCommitSha: string | undefined;

  for (const file of files) {
    if (file.path.endsWith(".gitkeep")) continue;
    const content =
      file.contentText ?? (await readPrivateProjectFile(file.storageKey)) ?? "";
    const contentUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoShort)}/contents/${file.path
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`;

    const existingFileRes = await fetch(
      `${contentUrl}?ref=${encodeURIComponent(branch)}`,
      { headers },
    );
    const existingSha = existingFileRes.ok
      ? ((await existingFileRes.json()) as { sha?: string }).sha
      : undefined;

    const putRes = await fetch(contentUrl, {
      method: "PUT",
      headers,
      body: JSON.stringify({
        message: commitMessage,
        branch,
        content: Buffer.from(content, "utf8").toString("base64"),
        ...(existingSha ? { sha: existingSha } : {}),
      }),
    });
    if (putRes.ok) {
      syncedCount += 1;
      const body = (await putRes.json()) as { commit?: { sha?: string } };
      lastCommitSha = body.commit?.sha ?? lastCommitSha;
    }
  }

  const repoUrl = `https://github.com/${owner}/${repoShort}`;
  await db
    .update(projects)
    .set({ repoUrl, defaultBranch: branch, updatedAt: new Date() })
    .where(and(eq(projects.id, params.projectId), eq(projects.userId, params.userId)));

  const snapshot = await createProjectVersionSnapshot({
    userId: params.userId,
    projectId: params.projectId,
    commitMessage: `[GitHub Push] ${commitMessage}`,
    branchName: branch,
    gitCommitSha: lastCommitSha,
    authorAgent: "git-sync",
  });

  return {
    repoUrl,
    branch,
    syncedFiles: syncedCount,
    commitSha: lastCommitSha ?? null,
    version: snapshot,
  };
}
