import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  developmentTasks,
  executionLogs,
  executionRuns,
  projectArchitectures,
  projectFiles,
  projectMemories,
  projectRequirements,
  projects,
  projectTests,
} from "@/server/db/schema";
import { readPrivateProjectFile } from "@/server/storage/project-storage";

const MAX_CONTEXT_FILES = 6;
const MAX_TOTAL_CODE_CHARS = 12_000;
const MAX_FILE_SNIPPET_CHARS = 2_800;

function scoreFileRelevance(filePath: string, prompt: string): number {
  const lowerPath = filePath.toLowerCase();
  const promptLower = prompt.toLowerCase();
  const keywords = promptLower
    .split(/[^a-z0-9_.-]+/)
    .filter((w) => w.length >= 3);

  let score = 0;
  if (lowerPath.endsWith(".gitkeep")) return -1000;
  if (promptLower.includes(lowerPath)) score += 100;

  if (
    /^(package\.json|requirements\.txt|tsconfig\.json|readme\.md|dockerfile|vercel\.json)$/i.test(
      filePath,
    )
  ) {
    score += 35;
  }
  if (/schema|route|api|index\.|main\.|app\.|server|db/i.test(lowerPath)) {
    score += 20;
  }

  for (const kw of keywords) {
    if (lowerPath.includes(kw)) {
      score += 25;
    }
  }

  return score;
}

export async function buildBudgetedProjectContext(params: {
  userId: string;
  projectId: string;
  prompt: string;
}): Promise<string> {
  const db = getDb();
  const [
    [project],
    [requirements],
    architectures,
    files,
    tasks,
    memories,
    recentRuns,
    recentLogs,
    recentTests,
  ] = await Promise.all([
    db
      .select()
      .from(projects)
      .where(and(eq(projects.id, params.projectId), eq(projects.userId, params.userId))),
    db
      .select()
      .from(projectRequirements)
      .where(
        and(
          eq(projectRequirements.projectId, params.projectId),
          eq(projectRequirements.userId, params.userId),
        ),
      ),
    db
      .select()
      .from(projectArchitectures)
      .where(eq(projectArchitectures.projectId, params.projectId))
      .orderBy(desc(projectArchitectures.version))
      .limit(1),
    db
      .select()
      .from(projectFiles)
      .where(eq(projectFiles.projectId, params.projectId)),
    db
      .select()
      .from(developmentTasks)
      .where(eq(developmentTasks.projectId, params.projectId))
      .limit(10),
    db
      .select()
      .from(projectMemories)
      .where(eq(projectMemories.projectId, params.projectId))
      .limit(8),
    db
      .select()
      .from(executionRuns)
      .where(eq(executionRuns.projectId, params.projectId))
      .orderBy(desc(executionRuns.createdAt))
      .limit(3),
    db
      .select()
      .from(executionLogs)
      .where(eq(executionLogs.projectId, params.projectId))
      .orderBy(desc(executionLogs.createdAt))
      .limit(5),
    db
      .select()
      .from(projectTests)
      .where(eq(projectTests.projectId, params.projectId))
      .orderBy(desc(projectTests.createdAt))
      .limit(3),
  ]);

  if (!project) {
    return "";
  }

  const parts: string[] = [];
  parts.push(`Project: ${project.title} (v${project.version}, runtime=${project.runtime}, status=${project.status})`);
  if (project.description) {
    parts.push(`Description: ${project.description}`);
  }
  if (project.stackJson && Object.keys(project.stackJson).length > 0) {
    parts.push(`Stack: ${JSON.stringify(project.stackJson)}`);
  }

  if (requirements) {
    parts.push(
      `Requirements (${requirements.status}): ${requirements.ideaSummary}\nPlatforms: ${(requirements.targetPlatformsJson ?? []).join(", ")}\nLanguages: ${(requirements.languagesJson ?? []).join(", ")}\nFrameworks: ${(requirements.frameworksJson ?? []).join(", ")}\nDatabases: ${(requirements.databasesJson ?? []).join(", ")}`,
    );
  }

  const arch = architectures[0];
  if (arch) {
    parts.push(
      `Architecture v${arch.version} (${arch.status}): ${arch.summary}\nFolders: ${(arch.folderStructureJson ?? []).join(", ")}\nDB Summary: ${arch.databaseSchemaSummary}\nDependencies: ${(arch.dependenciesJson ?? []).join(", ")}`,
    );
  }

  if (memories.length > 0) {
    parts.push(
      `Project Memory:\n${memories.map((m) => `- [${m.memoryKey}] ${m.summary}`).join("\n")}`,
    );
  }

  if (tasks.length > 0) {
    parts.push(
      `Development Tasks:\n${tasks.map((t) => `- (${t.status}) [${t.agentRole}] ${t.title}`).join("\n")}`,
    );
  }

  const nonKeepFiles = files.filter((f) => !f.path.endsWith(".gitkeep"));
  parts.push(
    `File Tree (${nonKeepFiles.length} files): ${nonKeepFiles.map((f) => `${f.path} (${f.sizeBytes}B)`).join(", ")}`,
  );

  // Select only top scored files within token budget
  const rankedFiles = [...nonKeepFiles]
    .sort(
      (a, b) =>
        scoreFileRelevance(b.path, params.prompt) -
        scoreFileRelevance(a.path, params.prompt),
    )
    .slice(0, MAX_CONTEXT_FILES);

  let usedChars = 0;
  const snippets: string[] = [];
  for (const file of rankedFiles) {
    if (usedChars >= MAX_TOTAL_CODE_CHARS) break;
    const raw =
      file.contentText ?? (await readPrivateProjectFile(file.storageKey)) ?? "";
    if (!raw) continue;
    const remaining = MAX_TOTAL_CODE_CHARS - usedChars;
    const sliceLen = Math.min(MAX_FILE_SNIPPET_CHARS, remaining);
    const trimmed =
      raw.length > sliceLen
        ? `${raw.slice(0, sliceLen)}\n... [truncated ${raw.length - sliceLen} chars]`
        : raw;
    usedChars += trimmed.length;
    snippets.push(`--- ${file.path} ---\n${trimmed}`);
  }
  if (snippets.length > 0) {
    parts.push(`Relevant Source Files:\n${snippets.join("\n\n")}`);
  }

  if (recentRuns.length > 0 || recentTests.length > 0 || recentLogs.length > 0) {
    const logsBlock = [
      ...recentRuns.map(
        (r) => `Run(${r.kind}/${r.status}, exit=${r.exitCode ?? "?"}): ${r.stderrExcerpt || r.stdoutExcerpt || ""}`,
      ),
      ...recentTests.map(
        (t) => `Test(${t.suiteName}/${t.status}): ${t.passedCount} passed, ${t.failedCount} failed`,
      ),
      ...recentLogs.map((l) => `${l.command} [${l.stream}]: ${l.content.slice(0, 300)}`),
    ];
    parts.push(`Recent Execution & Test Signals:\n${logsBlock.join("\n")}`);
  }

  return parts.join("\n\n");
}
