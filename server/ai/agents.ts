import { z } from "zod";
import { AppError } from "@/lib/errors";
import { type AiProviderSlug, type AiTaskType } from "./providers";
import { routeAiRequest } from "./router";

export type AgentRole =
  | "project_manager"
  | "software_architect"
  | "frontend_developer"
  | "backend_developer"
  | "database_engineer"
  | "debugging"
  | "testing"
  | "code_review"
  | "security"
  | "documentation"
  | "deployment";

export interface AgentProfile {
  role: AgentRole;
  title: string;
  taskType: AiTaskType;
  scope: string;
  systemPrompt: string;
}

export const AGENT_PROFILES: Record<AgentRole, AgentProfile> = {
  project_manager: {
    role: "project_manager",
    title: "Project Manager Agent",
    taskType: "planning",
    scope: "Requirements, milestones, task breakdown, and cross-agent coordination.",
    systemPrompt:
      "You are the CampusGrow Project Manager Agent. Break software requirements into actionable engineering tasks, ask clarifying questions when scope is ambiguous, and propose realistic phased tasks.",
  },
  software_architect: {
    role: "software_architect",
    title: "Software Architect Agent",
    taskType: "architecture",
    scope: "System architecture, stack selection, API contracts, folder layout, and dependencies.",
    systemPrompt:
      "You are the CampusGrow Software Architect Agent. Design clean, modular system architectures, database boundaries, folder trees, API contracts, and dependency lists tailored to the requested stack.",
  },
  frontend_developer: {
    role: "frontend_developer",
    title: "Frontend Developer Agent",
    taskType: "coding",
    scope: "Mobile-first UI components, accessible layouts, state management, and API wiring.",
    systemPrompt:
      "You are the CampusGrow Frontend Developer Agent. Implement accessible, responsive UI code and connect cleanly to existing backend APIs without placeholder data.",
  },
  backend_developer: {
    role: "backend_developer",
    title: "Backend Developer Agent",
    taskType: "coding",
    scope: "API endpoints, business logic, input validation, auth boundaries, and integrations.",
    systemPrompt:
      "You are the CampusGrow Backend Developer Agent. Implement modular, strongly typed API handlers, service layers, Zod validation, and auth guards.",
  },
  database_engineer: {
    role: "database_engineer",
    title: "Database Engineer Agent",
    taskType: "architecture",
    scope: "Schemas, migrations, indexes, foreign keys, and query performance.",
    systemPrompt:
      "You are the CampusGrow Database Engineer Agent. Design normalized schemas, safe migrations, foreign-key cascades, and indexed queries.",
  },
  debugging: {
    role: "debugging",
    title: "Debugging Agent",
    taskType: "debugging",
    scope: "Root-cause analysis of runtime errors, stack traces, build failures, and targeted fixes.",
    systemPrompt:
      "You are the CampusGrow Debugging Agent. Analyze exact execution logs and stack traces, identify root causes without guessing, and produce minimal targeted file fixes.",
  },
  testing: {
    role: "testing",
    title: "Testing Agent",
    taskType: "testing",
    scope: "Unit tests, API tests, edge-case coverage, and regression checks.",
    systemPrompt:
      "You are the CampusGrow Testing Agent. Author meaningful executable unit and integration tests for real behaviors and edge cases.",
  },
  code_review: {
    role: "code_review",
    title: "Code Review Agent",
    taskType: "debugging",
    scope: "Maintainability, duplication removal, error handling, and type safety review.",
    systemPrompt:
      "You are the CampusGrow Code Review Agent. Inspect project code for bugs, duplicated logic, weak error handling, and maintainability improvements.",
  },
  security: {
    role: "security",
    title: "Security Agent",
    taskType: "security",
    scope: "AuthZ/AuthN boundaries, secret exposure checks, injection prevention, and dependency risks.",
    systemPrompt:
      "You are the CampusGrow Security Agent. Audit authentication checks, project ownership filters, secret handling, input sanitization, and insecure dependencies.",
  },
  documentation: {
    role: "documentation",
    title: "Documentation Agent",
    taskType: "documentation",
    scope: "README guides, setup instructions, API references, and architecture notes.",
    systemPrompt:
      "You are the CampusGrow Documentation Agent. Write accurate README files, API docs, and setup instructions strictly reflecting real files and env vars in the project.",
  },
  deployment: {
    role: "deployment",
    title: "Deployment Agent",
    taskType: "architecture",
    scope: "Build configs, env var checklists, container/cloud target setup, and deployment prep.",
    systemPrompt:
      "You are the CampusGrow Deployment Agent. Prepare accurate deployment configurations, Dockerfiles, CI workflows, and environment variable checklists without exposing secrets.",
  },
};

export const agentOutputSchema = z.object({
  summary: z.string().min(3).max(1200),
  analysis: z.string().max(4000).default(""),
  planTasks: z
    .array(
      z.object({
        agentRole: z.string().default("backend_developer"),
        title: z.string().min(2).max(160),
        description: z.string().max(500).default(""),
        priority: z.enum(["low", "medium", "high"]).default("medium"),
      }),
    )
    .max(12)
    .default([]),
  filesToWrite: z
    .array(
      z.object({
        path: z.string().min(1).max(240),
        content: z.string().max(100_000),
      }),
    )
    .max(15)
    .default([]),
  recommendedCommands: z.array(z.string().max(200)).max(8).default([]),
  warnings: z.array(z.string().max(400)).max(10).default([]),
  clarificationQuestions: z.array(z.string().max(300)).max(5).default([]),
});

export type AgentOutput = z.infer<typeof agentOutputSchema>;

export async function runSpecialistAgent(params: {
  agentRole: AgentRole;
  userId: string;
  projectId: string;
  instruction: string;
  projectContext: string;
  preferredProvider?: AiProviderSlug;
  preferredModel?: string;
}): Promise<{
  agentRole: AgentRole;
  providerSlug: AiProviderSlug;
  modelId: string;
  tokenCount: number;
  latencyMs: number;
  output: AgentOutput;
}> {
  const profile = AGENT_PROFILES[params.agentRole];
  const systemInstruction = [
    profile.systemPrompt,
    `Strict output format: Return valid JSON only with shape:`,
    `{"summary": string, "analysis": string, "planTasks": [{"agentRole": string, "title": string, "description": string, "priority": "low"|"medium"|"high"}], "filesToWrite": [{"path": string, "content": string}], "recommendedCommands": [string], "warnings": [string], "clarificationQuestions": [string]}`,
    `Only include filesToWrite if actual code or config changes are needed. Never include API keys or fake test pass claims.`,
  ].join("\n\n");

  const aiRes = await routeAiRequest(
    {
      systemInstruction,
      messages: [
        {
          role: "user",
          content: [
            `Active Agent: ${profile.title} (${profile.role})`,
            `Project Context:\n${params.projectContext || "New project workspace."}`,
            `Task Instruction:\n${params.instruction}`,
          ].join("\n\n"),
        },
      ],
      jsonMode: true,
    },
    {
      taskType: profile.taskType,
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

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(stripped);
  } catch {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `${profile.title} returned invalid JSON output.`,
      502,
    );
  }

  const validated = agentOutputSchema.safeParse(parsedRaw);
  if (!validated.success) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `${profile.title} output failed schema validation: ${validated.error.issues[0]?.message ?? "invalid shape"}`,
      502,
    );
  }

  return {
    agentRole: params.agentRole,
    providerSlug: aiRes.providerSlug,
    modelId: aiRes.modelId,
    tokenCount: aiRes.tokenCount,
    latencyMs: aiRes.latencyMs,
    output: validated.data,
  };
}
