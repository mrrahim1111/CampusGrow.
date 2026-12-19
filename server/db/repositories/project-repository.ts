import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  executionRuns,
  generationJobs,
  projectFiles,
  projects,
} from "@/server/db/schema";

export async function listUserProjects(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.updatedAt));
}

export async function findOwnedProject(userId: string, projectId: string) {
  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)));
  return project ?? null;
}

export async function getOwnedProjectDetails(userId: string, projectId: string) {
  const project = await findOwnedProject(userId, projectId);
  if (!project) {
    return null;
  }

  const db = getDb();
  const [files, jobs, runs] = await Promise.all([
    db
      .select({
        id: projectFiles.id,
        projectId: projectFiles.projectId,
        userId: projectFiles.userId,
        path: projectFiles.path,
        mimeType: projectFiles.mimeType,
        storageKey: projectFiles.storageKey,
        sizeBytes: projectFiles.sizeBytes,
        sha256: projectFiles.sha256,
        updatedAt: projectFiles.updatedAt,
      })
      .from(projectFiles)
      .where(
        and(
          eq(projectFiles.projectId, projectId),
          eq(projectFiles.userId, userId),
        ),
      )
      .orderBy(asc(projectFiles.path)),
    db
      .select()
      .from(generationJobs)
      .where(
        and(
          eq(generationJobs.projectId, projectId),
          eq(generationJobs.userId, userId),
        ),
      )
      .orderBy(desc(generationJobs.createdAt)),
    db
      .select()
      .from(executionRuns)
      .where(
        and(
          eq(executionRuns.projectId, projectId),
          eq(executionRuns.userId, userId),
        ),
      )
      .orderBy(desc(executionRuns.createdAt)),
  ]);

  return { project, files, jobs, runs };
}

export async function createProjectRecord(data: {
  userId: string;
  title: string;
  description: string;
  templateSlug?: string;
  runtime: "node22" | "python312";
}) {
  const db = getDb();
  const id = crypto.randomUUID();
  const safeUser = data.userId.replace(/[^a-zA-Z0-9_-]/g, "_");
  const [created] = await db
    .insert(projects)
    .values({
      id,
      userId: data.userId,
      title: data.title,
      description: data.description,
      templateSlug: data.templateSlug ?? null,
      runtime: data.runtime,
      status: "draft",
      version: 1,
      storagePrefix: `projects/${safeUser}/${id}`,
    })
    .returning();
  return created!;
}

export async function updateOwnedProjectRecord(
  userId: string,
  projectId: string,
  patch: {
    title?: string;
    description?: string;
    runtime?: "node22" | "python312";
    archivedAt?: Date | null;
    status?:
      | "draft"
      | "queued"
      | "generating"
      | "generated"
      | "installing"
      | "build_passed"
      | "tests_passed"
      | "running"
      | "failed";
    bumpVersion?: boolean;
  },
) {
  const db = getDb();
  const [updated] = await db
    .update(projects)
    .set({
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description }
        : {}),
      ...(patch.runtime !== undefined ? { runtime: patch.runtime } : {}),
      ...(patch.archivedAt !== undefined ? { archivedAt: patch.archivedAt } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.bumpVersion ? { version: sql`${projects.version} + 1` } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .returning();
  return updated ?? null;
}

export async function deleteOwnedProject(userId: string, projectId: string) {
  const db = getDb();
  const [deleted] = await db
    .delete(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .returning();
  return deleted ?? null;
}

export async function findOwnedProjectFile(
  userId: string,
  projectId: string,
  filePath: string,
) {
  const db = getDb();
  const [file] = await db
    .select()
    .from(projectFiles)
    .where(
      and(
        eq(projectFiles.projectId, projectId),
        eq(projectFiles.userId, userId),
        eq(projectFiles.path, filePath),
      ),
    );
  return file ?? null;
}

export async function upsertProjectFileRecord(data: {
  projectId: string;
  userId: string;
  path: string;
  mimeType: string;
  storageKey: string;
  contentText?: string;
  sizeBytes: number;
  sha256: string;
}) {
  const db = getDb();
  const now = new Date();
  const [saved] = await db
    .insert(projectFiles)
    .values({
      ...data,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [projectFiles.projectId, projectFiles.path],
      set: {
        mimeType: data.mimeType,
        storageKey: data.storageKey,
        ...(data.contentText !== undefined ? { contentText: data.contentText } : {}),
        sizeBytes: data.sizeBytes,
        sha256: data.sha256,
        updatedAt: now,
      },
    })
    .returning();
  return saved!;
}

export async function deleteOwnedProjectFileRecord(
  userId: string,
  projectId: string,
  filePath: string,
) {
  const db = getDb();
  const [deleted] = await db
    .delete(projectFiles)
    .where(
      and(
        eq(projectFiles.projectId, projectId),
        eq(projectFiles.userId, userId),
        eq(projectFiles.path, filePath),
      ),
    )
    .returning();
  return deleted ?? null;
}

export async function findGenerationJobByIdempotencyKey(
  userId: string,
  idempotencyKey: string,
) {
  const db = getDb();
  const [job] = await db
    .select()
    .from(generationJobs)
    .where(
      and(
        eq(generationJobs.userId, userId),
        eq(generationJobs.idempotencyKey, idempotencyKey),
      ),
    );
  return job ?? null;
}

export async function findOwnedGenerationJob(
  userId: string,
  projectId: string,
  jobId: string,
) {
  const db = getDb();
  const [job] = await db
    .select()
    .from(generationJobs)
    .where(
      and(
        eq(generationJobs.id, jobId),
        eq(generationJobs.projectId, projectId),
        eq(generationJobs.userId, userId),
      ),
    );
  return job ?? null;
}

export async function createGenerationJobRecord(data: {
  projectId: string;
  userId: string;
  idempotencyKey: string;
  prompt: string;
}) {
  const db = getDb();
  const [job] = await db
    .insert(generationJobs)
    .values({
      projectId: data.projectId,
      userId: data.userId,
      idempotencyKey: data.idempotencyKey,
      prompt: data.prompt,
      status: "queued",
      attempts: 0,
    })
    .returning();
  return job!;
}

export async function updateGenerationJobRecord(
  jobId: string,
  patch: {
    status: "queued" | "running" | "succeeded" | "failed" | "canceled";
    modelId?: string | null;
    summary?: string | null;
    errorMessage?: string | null;
    incrementAttempt?: boolean;
    startedAt?: Date | null;
    finishedAt?: Date | null;
  },
) {
  const db = getDb();
  const [updated] = await db
    .update(generationJobs)
    .set({
      status: patch.status,
      ...(patch.modelId !== undefined ? { modelId: patch.modelId } : {}),
      ...(patch.summary !== undefined ? { summary: patch.summary } : {}),
      ...(patch.errorMessage !== undefined
        ? { errorMessage: patch.errorMessage }
        : {}),
      ...(patch.incrementAttempt
        ? { attempts: sql`${generationJobs.attempts} + 1` }
        : {}),
      ...(patch.startedAt !== undefined ? { startedAt: patch.startedAt } : {}),
      ...(patch.finishedAt !== undefined
        ? { finishedAt: patch.finishedAt }
        : {}),
    })
    .where(eq(generationJobs.id, jobId))
    .returning();
  return updated!;
}

export async function listUserExecutionRuns(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(executionRuns)
    .where(eq(executionRuns.userId, userId))
    .orderBy(desc(executionRuns.createdAt))
    .limit(20);
}

export async function createExecutionRunRecord(data: {
  userId: string;
  projectId?: string;
  kind: "practice" | "install" | "build" | "test" | "run";
  runtime: string;
  status: "queued" | "running" | "passed" | "failed" | "timed_out" | "canceled";
  exitCode?: number;
  stdoutExcerpt?: string;
  stderrExcerpt?: string;
  durationMs?: number;
}) {
  const db = getDb();
  const [run] = await db
    .insert(executionRuns)
    .values({
      userId: data.userId,
      projectId: data.projectId ?? null,
      kind: data.kind,
      runtime: data.runtime,
      status: data.status,
      exitCode: data.exitCode ?? null,
      stdoutExcerpt: data.stdoutExcerpt ?? null,
      stderrExcerpt: data.stderrExcerpt ?? null,
      durationMs: data.durationMs ?? null,
      finishedAt:
        data.status === "queued" || data.status === "running"
          ? null
          : new Date(),
    })
    .returning();
  return run!;
}
