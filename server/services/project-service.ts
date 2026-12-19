import { AppError } from "@/lib/errors";
import {
  executionRunSchema,
  generationJobActionSchema,
  projectCreateSchema,
  projectFileRenameSchema,
  projectFileUpsertSchema,
  projectGenerateSchema,
  projectUpdateSchema,
} from "@/lib/validation/schemas";
import { generateProjectFilesWithAi } from "@/server/ai/adapter";
import { runInIsolatedSandbox } from "@/server/execution/adapter";
import {
  createExecutionRunRecord,
  createGenerationJobRecord,
  createProjectRecord,
  deleteOwnedProject,
  deleteOwnedProjectFileRecord,
  findGenerationJobByIdempotencyKey,
  findOwnedGenerationJob,
  findOwnedProject,
  findOwnedProjectFile,
  getOwnedProjectDetails,
  listUserExecutionRuns,
  listUserProjects,
  updateGenerationJobRecord,
  updateOwnedProjectRecord,
  upsertProjectFileRecord,
} from "@/server/db/repositories/project-repository";
import { enforceDistributedRateLimit } from "@/server/security/rate-limit";
import {
  deletePrivateProjectFile,
  deleteProjectStorageFolder,
  normalizeProjectFilePath,
  putPrivateProjectFile,
  readPrivateProjectFile,
} from "@/server/storage/project-storage";
import { logLearningActivity } from "./learning-service";
import { createNotification } from "./notification-service";

function buildStarterScaffold(params: {
  title: string;
  description: string;
  runtime: "node22" | "python312";
}): Array<{ path: string; content: string }> {
  const readme = `# ${params.title}\n\n${params.description || "CampusGrow engineering workspace starter."}\n\n## Run\nVerify behavior using tests or an isolated execution runtime.\n`;
  if (params.runtime === "python312") {
    return [
      { path: "README.md", content: readme },
      {
        path: "main.py",
        content: `def greet(name: str = "CampusGrow") -> str:\n    return f"Hello from {name}!"\n\nif __name__ == "__main__":\n    print(greet())\n`,
      },
      {
        path: "test_main.py",
        content: `from main import greet\n\ndef test_greet():\n    assert greet("Engineer") == "Hello from Engineer!"\n`,
      },
    ];
  }
  return [
    { path: "README.md", content: readme },
    {
      path: "src/index.js",
      content: `export function greet(name = "CampusGrow") {\n  return \`Hello from \${name}!\`;\n}\n\nconsole.log(greet());\n`,
    },
    {
      path: "package.json",
      content: JSON.stringify(
        {
          name: params.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "campusgrow-project",
          version: "1.0.0",
          type: "module",
          scripts: {
            start: "node src/index.js",
          },
        },
        null,
        2,
      ),
    },
  ];
}

export async function getStudentProjects(userId: string) {
  return listUserProjects(userId);
}

export async function createStudentProject(userId: string, input: unknown) {
  const parsed = projectCreateSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid project details.",
      400,
    );
  }
  const project = await createProjectRecord({ userId, ...parsed.data });

  // Seed initial starter files cleanly inside private workspace storage
  const starterFiles = buildStarterScaffold({
    title: project.title,
    description: project.description,
    runtime: parsed.data.runtime,
  });

  for (const file of starterFiles) {
    const stored = await putPrivateProjectFile({
      userId,
      projectId: project.id,
      filePath: file.path,
      content: file.content,
    });
    await upsertProjectFileRecord({
      projectId: project.id,
      userId,
      path: stored.normalizedPath,
      mimeType: stored.mimeType,
      storageKey: stored.storageKey,
      contentText: file.content,
      sizeBytes: stored.sizeBytes,
      sha256: stored.sha256,
    });
  }

  return project;
}

export async function updateStudentProject(
  userId: string,
  projectId: string,
  input: unknown,
) {
  const parsed = projectUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid project update.",
      400,
    );
  }

  const { archived, ...rest } = parsed.data;
  const updated = await updateOwnedProjectRecord(userId, projectId, {
    ...rest,
    ...(archived !== undefined
      ? { archivedAt: archived ? new Date() : null }
      : {}),
    bumpVersion: true,
  });
  if (!updated) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }
  return updated;
}

export async function getStudentProjectDetail(
  userId: string,
  projectId: string,
) {
  const detail = await getOwnedProjectDetails(userId, projectId);
  if (!detail) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }
  return detail;
}

export async function removeStudentProject(userId: string, projectId: string) {
  const deleted = await deleteOwnedProject(userId, projectId);
  if (!deleted) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }
  await deleteProjectStorageFolder(userId, projectId);
  return deleted;
}

export async function getStudentProjectFile(
  userId: string,
  projectId: string,
  rawPath: string,
) {
  const safePath = normalizeProjectFilePath(rawPath);
  const file = await findOwnedProjectFile(userId, projectId, safePath);
  if (!file) {
    throw new AppError("NOT_FOUND", "Project file not found.", 404);
  }
  const storedContent = await readPrivateProjectFile(file.storageKey);
  const content = storedContent ?? file.contentText;
  if (content === null || content === undefined) {
    throw new AppError("NOT_FOUND", "Project file object missing in storage.", 404);
  }
  return { file, content };
}

export async function saveStudentProjectFile(
  userId: string,
  projectId: string,
  input: unknown,
) {
  const parsed = projectFileUpsertSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid file payload.",
      400,
    );
  }

  const project = await findOwnedProject(userId, projectId);
  if (!project) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const stored = await putPrivateProjectFile({
    userId,
    projectId,
    filePath: parsed.data.path,
    content: parsed.data.content,
  });

  const saved = await upsertProjectFileRecord({
    projectId,
    userId,
    path: stored.normalizedPath,
    mimeType: stored.mimeType,
    storageKey: stored.storageKey,
    contentText: parsed.data.content,
    sizeBytes: stored.sizeBytes,
    sha256: stored.sha256,
  });

  const updatedProject = await updateOwnedProjectRecord(userId, projectId, {
    bumpVersion: true,
  });

  return { file: saved, project: updatedProject };
}

export async function removeStudentProjectFile(
  userId: string,
  projectId: string,
  rawPath: string,
) {
  const safePath = normalizeProjectFilePath(rawPath);
  const deleted = await deleteOwnedProjectFileRecord(userId, projectId, safePath);
  if (!deleted) {
    throw new AppError("NOT_FOUND", "Project file not found.", 404);
  }
  await deletePrivateProjectFile(deleted.storageKey);
  await updateOwnedProjectRecord(userId, projectId, { bumpVersion: true });
  return deleted;
}

export async function renameStudentProjectFile(
  userId: string,
  projectId: string,
  input: unknown,
) {
  const parsed = projectFileRenameSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid rename payload.",
      400,
    );
  }

  const fromPath = normalizeProjectFilePath(parsed.data.fromPath);
  const toPath = normalizeProjectFilePath(parsed.data.toPath);
  if (fromPath === toPath) {
    throw new AppError("BAD_REQUEST", "New file path matches existing path.", 400);
  }

  const existing = await findOwnedProjectFile(userId, projectId, fromPath);
  if (!existing) {
    throw new AppError("NOT_FOUND", "Source file not found.", 404);
  }

  const collision = await findOwnedProjectFile(userId, projectId, toPath);
  if (collision) {
    throw new AppError("CONFLICT", `A file already exists at "${toPath}".`, 409);
  }

  const content =
    (await readPrivateProjectFile(existing.storageKey)) ?? existing.contentText ?? "";

  const stored = await putPrivateProjectFile({
    userId,
    projectId,
    filePath: toPath,
    content,
  });

  const saved = await upsertProjectFileRecord({
    projectId,
    userId,
    path: stored.normalizedPath,
    mimeType: stored.mimeType,
    storageKey: stored.storageKey,
    contentText: content,
    sizeBytes: stored.sizeBytes,
    sha256: stored.sha256,
  });

  await deleteOwnedProjectFileRecord(userId, projectId, fromPath);
  await deletePrivateProjectFile(existing.storageKey);
  const updatedProject = await updateOwnedProjectRecord(userId, projectId, {
    bumpVersion: true,
  });

  return { file: saved, fromPath, toPath: stored.normalizedPath, project: updatedProject };
}

export async function duplicateStudentProject(userId: string, projectId: string) {
  const detail = await getOwnedProjectDetails(userId, projectId);
  if (!detail) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const runtime =
    detail.project.runtime === "python312" ? "python312" : "node22";
  const cloned = await createProjectRecord({
    userId,
    title: `${detail.project.title} (Copy)`.slice(0, 120),
    description: detail.project.description,
    templateSlug: detail.project.templateSlug ?? undefined,
    runtime,
  });

  for (const sourceFile of detail.files) {
    const content =
      (await readPrivateProjectFile(sourceFile.storageKey)) ?? "";
    const stored = await putPrivateProjectFile({
      userId,
      projectId: cloned.id,
      filePath: sourceFile.path,
      content,
    });
    await upsertProjectFileRecord({
      projectId: cloned.id,
      userId,
      path: stored.normalizedPath,
      mimeType: stored.mimeType,
      storageKey: stored.storageKey,
      contentText: content,
      sizeBytes: stored.sizeBytes,
      sha256: stored.sha256,
    });
  }

  return cloned;
}

async function executeGenerationJob(params: {
  userId: string;
  projectId: string;
  jobId: string;
  title: string;
  description: string;
  runtime: "node22" | "python312";
  prompt: string;
}) {
  await updateGenerationJobRecord(params.jobId, {
    status: "running",
    incrementAttempt: true,
    startedAt: new Date(),
  });
  await updateOwnedProjectRecord(params.userId, params.projectId, {
    status: "generating",
  });

  try {
    const generated = await generateProjectFilesWithAi({
      title: params.title,
      description: params.description,
      prompt: params.prompt,
      runtime: params.runtime,
    });

    for (const file of generated.payload.files) {
      const stored = await putPrivateProjectFile({
        userId: params.userId,
        projectId: params.projectId,
        filePath: file.path,
        content: file.content,
      });
      await upsertProjectFileRecord({
        projectId: params.projectId,
        userId: params.userId,
        path: stored.normalizedPath,
        mimeType: stored.mimeType,
        storageKey: stored.storageKey,
        contentText: file.content,
        sizeBytes: stored.sizeBytes,
        sha256: stored.sha256,
      });
    }

    const finishedJob = await updateGenerationJobRecord(params.jobId, {
      status: "succeeded",
      modelId: generated.modelId,
      summary: generated.payload.summary,
      errorMessage: null,
      finishedAt: new Date(),
    });
    const updatedProject = await updateOwnedProjectRecord(
      params.userId,
      params.projectId,
      { status: "generated", bumpVersion: true },
    );

    await logLearningActivity({
      userId: params.userId,
      activityType: "project_generated",
      targetType: "project",
      targetId: params.projectId,
      title: params.title,
      href: `/projects/${params.projectId}`,
      durationMinutes: 15,
    });

    await createNotification({
      userId: params.userId,
      kind: "project",
      title: `Project generated: ${params.title}`,
      body: "Files are saved in your Workspace. Run build or tests to verify execution.",
      href: `/projects/${params.projectId}`,
    });

    return { job: finishedJob, project: updatedProject };
  } catch (err) {
    const message =
      err instanceof AppError
        ? err.message
        : "Project generation failed unexpectedly.";
    await updateGenerationJobRecord(params.jobId, {
      status: "failed",
      errorMessage: message,
      finishedAt: new Date(),
    });
    await updateOwnedProjectRecord(params.userId, params.projectId, {
      status: "failed",
    });
    throw err;
  }
}

export async function generateStudentProject(
  userId: string,
  projectId: string,
  input: unknown,
) {
  await enforceDistributedRateLimit(`project-gen:${userId}`, 8, 60_000);

  const parsed = projectGenerateSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid generation request.",
      400,
    );
  }

  const project = await findOwnedProject(userId, projectId);
  if (!project) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const idempotencyKey =
    parsed.data.idempotencyKey ?? `${projectId}:${crypto.randomUUID()}`;
  const existing = await findGenerationJobByIdempotencyKey(userId, idempotencyKey);
  if (existing) {
    return { job: existing, project, deduplicated: true };
  }

  const job = await createGenerationJobRecord({
    projectId,
    userId,
    idempotencyKey,
    prompt: parsed.data.prompt,
  });

  const runtime = project.runtime === "python312" ? "python312" : "node22";
  return executeGenerationJob({
    userId,
    projectId,
    jobId: job.id,
    title: project.title,
    description: project.description,
    runtime,
    prompt: parsed.data.prompt,
  });
}

export async function manageGenerationJob(
  userId: string,
  projectId: string,
  input: unknown,
) {
  const parsed = generationJobActionSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError("BAD_REQUEST", "Invalid job action.", 400);
  }

  const project = await findOwnedProject(userId, projectId);
  if (!project) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const job = await findOwnedGenerationJob(userId, projectId, parsed.data.jobId);
  if (!job) {
    throw new AppError("NOT_FOUND", "Generation job not found.", 404);
  }

  if (parsed.data.action === "cancel") {
    if (job.status !== "queued" && job.status !== "running") {
      throw new AppError(
        "CONFLICT",
        `Cannot cancel a job with status "${job.status}".`,
        409,
      );
    }
    const canceled = await updateGenerationJobRecord(job.id, {
      status: "canceled",
      finishedAt: new Date(),
    });
    return { job: canceled, project };
  }

  if (job.status !== "failed" && job.status !== "canceled") {
    throw new AppError(
      "CONFLICT",
      `Only failed or canceled jobs can be retried (current: "${job.status}").`,
      409,
    );
  }

  const runtime = project.runtime === "python312" ? "python312" : "node22";
  return executeGenerationJob({
    userId,
    projectId,
    jobId: job.id,
    title: project.title,
    description: project.description,
    runtime,
    prompt: job.prompt ?? project.description,
  });
}

export async function getStudentExecutions(userId: string) {
  return listUserExecutionRuns(userId);
}

export async function runCodeExecution(userId: string, input: unknown) {
  await enforceDistributedRateLimit(`execution:${userId}`, 15, 60_000);

  const parsed = executionRunSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid execution request.",
      400,
    );
  }

  if (parsed.data.projectId) {
    const owned = await findOwnedProject(userId, parsed.data.projectId);
    if (!owned) {
      throw new AppError("NOT_FOUND", "Project not found.", 404);
    }
  }

  try {
    const result = await runInIsolatedSandbox({
      runtime: parsed.data.runtime,
      code: parsed.data.code ?? "",
    });

    const run = await createExecutionRunRecord({
      userId,
      projectId: parsed.data.projectId,
      kind: parsed.data.kind,
      runtime: parsed.data.runtime,
      status: result.status,
      exitCode: result.exitCode,
      stdoutExcerpt: result.stdout.slice(0, 4000),
      stderrExcerpt: result.stderr.slice(0, 4000),
      durationMs: result.durationMs,
    });

    // Only mark project build/test/run status when actual sandbox execution passes
    if (parsed.data.projectId) {
      const nextStatus =
        result.status !== "passed"
          ? "failed"
          : parsed.data.kind === "build"
            ? "build_passed"
            : parsed.data.kind === "test"
              ? "tests_passed"
              : parsed.data.kind === "run"
                ? "running"
                : undefined;

      if (nextStatus) {
        await updateOwnedProjectRecord(userId, parsed.data.projectId, {
          status: nextStatus,
        });
      }
    }

    return run;
  } catch (err) {
    await createExecutionRunRecord({
      userId,
      projectId: parsed.data.projectId,
      kind: parsed.data.kind,
      runtime: parsed.data.runtime,
      status: "failed",
      stderrExcerpt:
        err instanceof AppError
          ? err.message
          : "Execution sandbox unavailable.",
    });
    throw err;
  }
}
