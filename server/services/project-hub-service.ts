import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { runSpecialistAgent, type AgentRole } from "@/server/ai/agents";
import { type AiProviderSlug } from "@/server/ai/providers";
import { routeAiRequest } from "@/server/ai/router";
import { getDb } from "@/server/db";
import {
  createExecutionRunRecord,
  createProjectRecord,
  findOwnedProject,
  getOwnedProjectDetails,
  updateOwnedProjectRecord,
  upsertProjectFileRecord,
} from "@/server/db/repositories/project-repository";
import {
  aiAgentTasks,
  aiExecutions,
  developmentTasks,
  executionEnvironments,
  executionLogs,
  projectArchitectures,
  projectFiles,
  projectMemories,
  projectRequirements,
  projects,
  projectTests,
} from "@/server/db/schema";
import {
  getExecutionCapabilities,
  runIsolatedProjectCommand,
} from "@/server/execution/adapter";
import {
  buildStackStarterFiles,
  inferExecutionRuntime,
} from "@/server/projects/stacks";
import { enforceDistributedRateLimit } from "@/server/security/rate-limit";
import {
  putPrivateProjectFile,
  readPrivateProjectFile,
} from "@/server/storage/project-storage";
import { listProjectDeployments } from "./deployment-service";
import { logLearningActivity } from "./learning-service";
import { buildBudgetedProjectContext } from "./project-intelligence";
import {
  createProjectVersionSnapshot,
  listProjectVersions,
} from "./version-service";

export const createHubProjectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).default(""),
  ideaSummary: z.string().trim().max(4000).optional(),
  targetPlatforms: z.array(z.string().trim().min(1)).max(8).default(["Web"]),
  languages: z.array(z.string().trim().min(1)).max(8).default(["JavaScript"]),
  frameworks: z.array(z.string().trim().min(1)).max(10).default([]),
  databases: z.array(z.string().trim().min(1)).max(6).default([]),
  aiIntegrations: z.array(z.string().trim().min(1)).max(6).default([]),
  functionalRequirements: z.array(z.string().trim().min(1)).max(15).default([]),
  clarifications: z
    .array(z.object({ question: z.string(), answer: z.string().optional() }))
    .max(10)
    .default([]),
  runtime: z.enum(["node22", "python312"]).optional(),
  creationMode: z.enum(["ai", "template", "manual"]).default("ai"),
  templateSlug: z.string().trim().max(80).optional(),
});

const normalizePriority = z.preprocess((val) => {
  const s = typeof val === "string" ? val.trim().toLowerCase() : "";
  if (/(high|critical|urgent|p0|p1)/.test(s)) return "high";
  if (/(low|minor|lowest|p3)/.test(s)) return "low";
  return "medium";
}, z.enum(["low", "medium", "high"]));

const architecturePlanSchema = z.object({
  summary: z.string().min(5).transform((s) => s.slice(0, 1500)),
  stackRecommendations: z
    .array(
      z.object({
        category: z.string(),
        choice: z.string(),
        reason: z.string(),
      }),
    )
    .max(12)
    .default([]),
  folderStructure: z.array(z.string()).max(40).default([]),
  databaseSchemaSummary: z
    .preprocess(
      (v) => (typeof v === "string" ? v : v ? JSON.stringify(v, null, 2) : ""),
      z.string().transform((s) => s.slice(0, 2000)),
    )
    .default(""),
  apiEndpoints: z
    .array(
      z.object({
        method: z.string(),
        path: z.string(),
        purpose: z.string(),
      }),
    )
    .max(20)
    .default([]),
  dependencies: z.array(z.string()).max(30).default([]),
  clarificationQuestions: z.array(z.string()).max(5).default([]),
  tasks: z
    .array(
      z.object({
        agentRole: z.string().default("backend_developer"),
        title: z.string().min(2).transform((s) => s.slice(0, 160)),
        description: z.string().transform((s) => s.slice(0, 500)).default(""),
        priority: normalizePriority,
      }),
    )
    .max(10)
    .default([]),
});

async function writeFilesToWorkspace(params: {
  userId: string;
  projectId: string;
  files: Array<{ path: string; content: string }>;
}) {
  const writtenPaths: string[] = [];
  for (const file of params.files) {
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
    writtenPaths.push(stored.normalizedPath);
  }
  return writtenPaths;
}

export async function createHubProject(userId: string, input: unknown) {
  const parsed = createHubProjectSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(
      "BAD_REQUEST",
      parsed.error.issues[0]?.message ?? "Invalid project creation payload.",
      400,
    );
  }

  const runtime = inferExecutionRuntime({
    languages: parsed.data.languages,
    frameworks: parsed.data.frameworks,
    explicitRuntime: parsed.data.runtime,
  });

  const project = await createProjectRecord({
    userId,
    title: parsed.data.title,
    description: parsed.data.description || parsed.data.ideaSummary || "",
    templateSlug: parsed.data.templateSlug,
    runtime,
  });

  const db = getDb();
  await db
    .update(projects)
    .set({
      stackJson: {
        targetPlatform: parsed.data.targetPlatforms[0] ?? "Web",
        languages: parsed.data.languages,
        frameworks: parsed.data.frameworks,
        databases: parsed.data.databases,
        aiIntegrations: parsed.data.aiIntegrations,
      },
    })
    .where(eq(projects.id, project.id));

  await db.insert(projectRequirements).values({
    projectId: project.id,
    userId,
    ideaSummary: parsed.data.ideaSummary || parsed.data.description || parsed.data.title,
    targetPlatformsJson: parsed.data.targetPlatforms,
    languagesJson: parsed.data.languages,
    frameworksJson: parsed.data.frameworks,
    databasesJson: parsed.data.databases,
    aiIntegrationsJson: parsed.data.aiIntegrations,
    functionalRequirementsJson: parsed.data.functionalRequirements,
    clarificationsJson: parsed.data.clarifications,
    status: parsed.data.creationMode === "manual" ? "finalized" : "draft",
  });

  const capabilities = getExecutionCapabilities();
  await db.insert(executionEnvironments).values({
    projectId: project.id,
    userId,
    providerKind: capabilities.providerKind,
    runtime,
    status: "idle",
    cpuLimit: capabilities.cpuLimit,
    memoryMb: capabilities.memoryMb,
    timeoutSeconds: capabilities.timeoutSeconds,
  });

  const starterFiles = buildStackStarterFiles({
    title: project.title,
    description: project.description,
    runtime,
    frameworks: parsed.data.frameworks,
    languages: parsed.data.languages,
  });

  await writeFilesToWorkspace({
    userId,
    projectId: project.id,
    files: starterFiles,
  });

  await createProjectVersionSnapshot({
    userId,
    projectId: project.id,
    commitMessage: "Initial project scaffold",
    authorAgent: parsed.data.creationMode,
  });

  return project;
}

export async function getProjectHubWorkspace(userId: string, projectId: string) {
  const detail = await getOwnedProjectDetails(userId, projectId);
  if (!detail) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const db = getDb();
  const [
    [requirements],
    architectures,
    tasks,
    agentTasks,
    aiRuns,
    [environment],
    logs,
    tests,
    versions,
    deployments,
  ] = await Promise.all([
    db
      .select()
      .from(projectRequirements)
      .where(
        and(
          eq(projectRequirements.projectId, projectId),
          eq(projectRequirements.userId, userId),
        ),
      ),
    db
      .select()
      .from(projectArchitectures)
      .where(eq(projectArchitectures.projectId, projectId))
      .orderBy(desc(projectArchitectures.version)),
    db
      .select()
      .from(developmentTasks)
      .where(eq(developmentTasks.projectId, projectId)),
    db
      .select()
      .from(aiAgentTasks)
      .where(eq(aiAgentTasks.projectId, projectId))
      .orderBy(desc(aiAgentTasks.createdAt))
      .limit(25),
    db
      .select()
      .from(aiExecutions)
      .where(eq(aiExecutions.projectId, projectId))
      .orderBy(desc(aiExecutions.createdAt))
      .limit(20),
    db
      .select()
      .from(executionEnvironments)
      .where(eq(executionEnvironments.projectId, projectId)),
    db
      .select()
      .from(executionLogs)
      .where(eq(executionLogs.projectId, projectId))
      .orderBy(desc(executionLogs.createdAt))
      .limit(40),
    db
      .select()
      .from(projectTests)
      .where(eq(projectTests.projectId, projectId))
      .orderBy(desc(projectTests.createdAt))
      .limit(15),
    listProjectVersions(userId, projectId),
    listProjectDeployments(userId, projectId),
  ]);

  return {
    ...detail,
    requirements: requirements ?? null,
    architectures,
    tasks,
    agentTasks,
    aiRuns,
    environment: environment ?? null,
    executionCapabilities: getExecutionCapabilities(),
    logs,
    tests,
    versions,
    deployments,
  };
}

export async function generateProjectArchitecturePlan(params: {
  userId: string;
  projectId: string;
  preferredProvider?: AiProviderSlug;
  preferredModel?: string;
  feedback?: string;
}) {
  await enforceDistributedRateLimit(`arch-plan:${params.userId}`, 10, 60_000);
  const owned = await findOwnedProject(params.userId, params.projectId);
  if (!owned) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const context = await buildBudgetedProjectContext({
    userId: params.userId,
    projectId: params.projectId,
    prompt: params.feedback || owned.description || owned.title,
  });

  const aiRes = await routeAiRequest(
    {
      systemInstruction: [
        "You are CampusGrow's Software Architect Agent & Project Manager.",
        "Produce a clean, modular JSON architecture blueprint matching:",
        '{ summary: string, stackRecommendations: [{category, choice, reason}], folderStructure: [string], databaseSchemaSummary: string, apiEndpoints: [{method, path, purpose}], dependencies: [string], clarificationQuestions: [string], tasks: [{agentRole, title, description, priority: "low" | "medium" | "high"}] }',
      ].join("\n"),
      messages: [
        {
          role: "user",
          content: [
            context,
            params.feedback ? `Student Architecture Notes: ${params.feedback}` : "",
          ]
            .filter(Boolean)
            .join("\n\n"),
        },
      ],
      jsonMode: true,
    },
    {
      taskType: "architecture",
      preferredProvider: params.preferredProvider,
      preferredModel: params.preferredModel,
      userId: params.userId,
      projectId: params.projectId,
      freeFirst: true,
    },
  );

  const stripped = aiRes.text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let decoded: unknown;
  try {
    decoded = JSON.parse(stripped);
  } catch {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Architecture planner returned invalid JSON.",
      502,
    );
  }

  const parsed = architecturePlanSchema.safeParse(decoded);
  if (!parsed.success) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `Architecture plan validation failed: ${parsed.error.issues[0]?.message ?? "invalid output"}`,
      502,
    );
  }

  const db = getDb();
  const existing = await db
    .select()
    .from(projectArchitectures)
    .where(eq(projectArchitectures.projectId, params.projectId))
    .orderBy(desc(projectArchitectures.version));
  const nextVersion = (existing[0]?.version ?? 0) + 1;

  const [created] = await db
    .insert(projectArchitectures)
    .values({
      projectId: params.projectId,
      userId: params.userId,
      version: nextVersion,
      summary: parsed.data.summary,
      stackRecommendationsJson: parsed.data.stackRecommendations,
      folderStructureJson: parsed.data.folderStructure,
      databaseSchemaSummary: parsed.data.databaseSchemaSummary,
      apiEndpointsJson: parsed.data.apiEndpoints,
      dependenciesJson: parsed.data.dependencies,
      status: "draft",
    })
    .returning();

  if (parsed.data.clarificationQuestions.length > 0) {
    await db
      .update(projectRequirements)
      .set({
        clarificationsJson: parsed.data.clarificationQuestions.map((q) => ({
          question: q,
        })),
        updatedAt: new Date(),
      })
      .where(eq(projectRequirements.projectId, params.projectId));
  }

  if (parsed.data.tasks.length > 0) {
    await db.insert(developmentTasks).values(
      parsed.data.tasks.map((t, index) => ({
        projectId: params.projectId,
        userId: params.userId,
        agentRole: t.agentRole,
        title: t.title,
        description: t.description,
        priority: t.priority,
        status: "pending",
        sortOrder: index + 1,
      })),
    );
  }

  return {
    architecture: created!,
    providerSlug: aiRes.providerSlug,
    modelId: aiRes.modelId,
    clarificationQuestions: parsed.data.clarificationQuestions,
  };
}

export async function approveProjectArchitecture(params: {
  userId: string;
  projectId: string;
  architectureId: string;
}) {
  const db = getDb();
  const [arch] = await db
    .select()
    .from(projectArchitectures)
    .where(
      and(
        eq(projectArchitectures.id, params.architectureId),
        eq(projectArchitectures.projectId, params.projectId),
        eq(projectArchitectures.userId, params.userId),
      ),
    );
  if (!arch) {
    throw new AppError("NOT_FOUND", "Architecture draft not found.", 404);
  }

  await db
    .update(projectArchitectures)
    .set({ status: "superseded" })
    .where(
      and(
        eq(projectArchitectures.projectId, params.projectId),
        eq(projectArchitectures.status, "approved"),
      ),
    );

  const [approved] = await db
    .update(projectArchitectures)
    .set({ status: "approved", approvedAt: new Date() })
    .where(eq(projectArchitectures.id, arch.id))
    .returning();

  await db
    .insert(projectMemories)
    .values({
      projectId: params.projectId,
      userId: params.userId,
      memoryKey: "approved_architecture",
      summary: arch.summary,
    })
    .onConflictDoUpdate({
      target: [projectMemories.projectId, projectMemories.memoryKey],
      set: { summary: arch.summary, updatedAt: new Date() },
    });

  return approved!;
}

export async function invokeProjectAgentTask(params: {
  userId: string;
  projectId: string;
  agentRole: AgentRole;
  instruction: string;
  preferredProvider?: AiProviderSlug;
  preferredModel?: string;
  applyFiles?: boolean;
}) {
  await enforceDistributedRateLimit(`agent-run:${params.userId}`, 15, 60_000);
  const owned = await findOwnedProject(params.userId, params.projectId);
  if (!owned) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const projectContext = await buildBudgetedProjectContext({
    userId: params.userId,
    projectId: params.projectId,
    prompt: params.instruction,
  });

  const agentRun = await runSpecialistAgent({
    agentRole: params.agentRole,
    userId: params.userId,
    projectId: params.projectId,
    instruction: params.instruction,
    projectContext,
    preferredProvider: params.preferredProvider,
    preferredModel: params.preferredModel,
  });

  const shouldWrite = params.applyFiles !== false;
  let writtenPaths: string[] = [];
  if (shouldWrite && agentRun.output.filesToWrite.length > 0) {
    writtenPaths = await writeFilesToWorkspace({
      userId: params.userId,
      projectId: params.projectId,
      files: agentRun.output.filesToWrite,
    });
    await updateOwnedProjectRecord(params.userId, params.projectId, {
      status: "generated",
      bumpVersion: true,
    });
    await createProjectVersionSnapshot({
      userId: params.userId,
      projectId: params.projectId,
      commitMessage: `[${params.agentRole}] ${agentRun.output.summary.slice(0, 90)}`,
      authorAgent: params.agentRole,
    });
  }

  const db = getDb();
  if (agentRun.output.planTasks.length > 0) {
    await db.insert(developmentTasks).values(
      agentRun.output.planTasks.map((t, idx) => ({
        projectId: params.projectId,
        userId: params.userId,
        agentRole: t.agentRole,
        title: t.title,
        description: t.description,
        priority: t.priority,
        status: "pending",
        sortOrder: idx + 1,
      })),
    );
  }

  const [savedTask] = await db
    .insert(aiAgentTasks)
    .values({
      projectId: params.projectId,
      userId: params.userId,
      agentRole: params.agentRole,
      promptSummary: params.instruction.slice(0, 400),
      responseJson: agentRun.output,
      filesTouchedJson: writtenPaths,
      status: "completed",
      finishedAt: new Date(),
    })
    .returning();

  await logLearningActivity({
    userId: params.userId,
    activityType: "project_generated",
    targetType: "project",
    targetId: params.projectId,
    title: `${owned.title} · ${params.agentRole}`,
    href: `/projects/${params.projectId}`,
    durationMinutes: 10,
  });

  return {
    task: savedTask!,
    providerSlug: agentRun.providerSlug,
    modelId: agentRun.modelId,
    tokenCount: agentRun.tokenCount,
    writtenPaths,
    output: agentRun.output,
  };
}

async function loadWorkspaceFilesForSandbox(userId: string, projectId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(projectFiles)
    .where(
      and(eq(projectFiles.projectId, projectId), eq(projectFiles.userId, userId)),
    );

  const loaded: Array<{ path: string; content: string }> = [];
  for (const row of rows) {
    if (row.path.endsWith(".gitkeep")) continue;
    const content =
      row.contentText ?? (await readPrivateProjectFile(row.storageKey)) ?? "";
    loaded.push({ path: row.path, content });
  }
  return loaded;
}

export async function executeProjectTerminalCommand(params: {
  userId: string;
  projectId: string;
  command: string;
}) {
  await enforceDistributedRateLimit(`terminal:${params.userId}`, 20, 60_000);
  const owned = await findOwnedProject(params.userId, params.projectId);
  if (!owned) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const runtime = owned.runtime === "python312" ? "python312" : "node22";
  const files = await loadWorkspaceFilesForSandbox(params.userId, params.projectId);
  const db = getDb();

  try {
    const result = await runIsolatedProjectCommand({
      runtime,
      command: params.command,
      files,
    });

    const run = await createExecutionRunRecord({
      userId: params.userId,
      projectId: params.projectId,
      kind: params.command.includes("test")
        ? "test"
        : params.command.includes("build")
          ? "build"
          : params.command.includes("install")
            ? "install"
            : "run",
      runtime,
      status: result.status,
      exitCode: result.exitCode,
      stdoutExcerpt: result.stdout.slice(0, 4000),
      stderrExcerpt: result.stderr.slice(0, 4000),
      durationMs: result.durationMs,
    });

    if (result.stdout) {
      await db.insert(executionLogs).values({
        projectId: params.projectId,
        userId: params.userId,
        executionRunId: run.id,
        command: params.command,
        stream: "stdout",
        content: result.stdout.slice(0, 8000),
      });
    }
    if (result.stderr) {
      await db.insert(executionLogs).values({
        projectId: params.projectId,
        userId: params.userId,
        executionRunId: run.id,
        command: params.command,
        stream: "stderr",
        content: result.stderr.slice(0, 8000),
      });
    }

    if (result.previewUrl) {
      await db
        .update(executionEnvironments)
        .set({
          previewUrl: result.previewUrl,
          status: "running",
          lastHeartbeatAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(executionEnvironments.projectId, params.projectId));
    }

    return { run, result };
  } catch (err) {
    const msg =
      err instanceof AppError
        ? err.message
        : "Isolated terminal runner unavailable.";
    await db.insert(executionLogs).values({
      projectId: params.projectId,
      userId: params.userId,
      command: params.command,
      stream: "stderr",
      content: msg,
    });
    throw err;
  }
}

export async function runProjectAutomatedTests(params: {
  userId: string;
  projectId: string;
  command?: string;
  autoDebugOnFailure?: boolean;
}) {
  const owned = await findOwnedProject(params.userId, params.projectId);
  if (!owned) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const runtime = owned.runtime === "python312" ? "python312" : "node22";
  const defaultCommand =
    runtime === "python312" ? "python3 -m pytest -q" : "npm test";
  const command = params.command?.trim() || defaultCommand;

  const { run, result } = await executeProjectTerminalCommand({
    userId: params.userId,
    projectId: params.projectId,
    command,
  });

  const db = getDb();
  const [testRow] = await db
    .insert(projectTests)
    .values({
      projectId: params.projectId,
      userId: params.userId,
      executionRunId: run.id,
      testType: "unit",
      suiteName: command,
      status: result.status === "passed" ? "passed" : "failed",
      passedCount: result.status === "passed" ? 1 : 0,
      failedCount: result.status === "passed" ? 0 : 1,
      summary:
        result.status === "passed"
          ? `Executed "${command}" cleanly in ${result.durationMs}ms.`
          : `Test command failed with exit code ${result.exitCode}.`,
      outputExcerpt: `${result.stdout}\n${result.stderr}`.trim().slice(0, 4000),
    })
    .returning();

  await updateOwnedProjectRecord(params.userId, params.projectId, {
    status: result.status === "passed" ? "tests_passed" : "failed",
  });

  let debugSuggestion: Awaited<ReturnType<typeof invokeProjectAgentTask>> | null =
    null;
  if (result.status !== "passed" && params.autoDebugOnFailure) {
    debugSuggestion = await invokeProjectAgentTask({
      userId: params.userId,
      projectId: params.projectId,
      agentRole: "debugging",
      instruction: `Tests failed running "${command}" (exit ${result.exitCode}). Output:\n${result.stderr || result.stdout}\nDiagnose the root cause and propose minimal fixes.`,
      applyFiles: false,
    }).catch(() => null);
  }

  return { test: testRow!, run, result, debugSuggestion };
}

export async function getProjectPreviewBundle(userId: string, projectId: string) {
  const owned = await findOwnedProject(userId, projectId);
  if (!owned) {
    throw new AppError("NOT_FOUND", "Project not found.", 404);
  }

  const db = getDb();
  const [[envRow], files] = await Promise.all([
    db
      .select()
      .from(executionEnvironments)
      .where(eq(executionEnvironments.projectId, projectId)),
    loadWorkspaceFilesForSandbox(userId, projectId),
  ]);

  if (envRow?.previewUrl) {
    return {
      mode: "live_runner" as const,
      previewUrl: envRow.previewUrl,
      srcDoc: null,
      message: "Connected to live isolated runner preview URL.",
    };
  }

  const indexHtml = files.find(
    (f) => f.path === "index.html" || f.path === "public/index.html",
  );
  if (indexHtml) {
    const cssFiles = files.filter((f) => f.path.endsWith(".css"));
    const jsFiles = files.filter(
      (f) =>
        f.path.endsWith(".js") &&
        !f.path.includes("test") &&
        !f.path.endsWith("config.js"),
    );

    const inlineCss = cssFiles.map((c) => `<style>\n${c.content}\n</style>`).join("\n");
    const inlineJs = jsFiles
      .map((j) => `<script>\n${j.content.replace(/<\/script>/gi, "<\\/script>")}\n</script>`)
      .join("\n");

    let doc = indexHtml.content;
    if (inlineCss) {
      doc = doc.includes("</head>")
        ? doc.replace("</head>", `${inlineCss}\n</head>`)
        : `${inlineCss}\n${doc}`;
    }
    if (inlineJs) {
      doc = doc.includes("</body>")
        ? doc.replace("</body>", `${inlineJs}\n</body>`)
        : `${doc}\n${inlineJs}`;
    }

    return {
      mode: "static_bundle" as const,
      previewUrl: null,
      srcDoc: doc,
      message: "Rendering client-side HTML/CSS/JS files from your Workspace.",
    };
  }

  const capabilities = getExecutionCapabilities();
  return {
    mode: "unavailable" as const,
    previewUrl: null,
    srcDoc: null,
    message: capabilities.configured
      ? "No index.html found. Start a server or inspect API logs in the Terminal tab."
      : "Live server previews require a cloud runner (`EXECUTION_RUNNER_URL` or `E2B_API_KEY`) or an `index.html` static entrypoint.",
  };
}
