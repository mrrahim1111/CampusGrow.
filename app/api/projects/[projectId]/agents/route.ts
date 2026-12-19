import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { AGENT_PROFILES, type AgentRole } from "@/server/ai/agents";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { invokeProjectAgentTask } from "@/server/services/project-hub-service";

const agentRunSchema = z.object({
  agentRole: z.enum([
    "project_manager",
    "software_architect",
    "frontend_developer",
    "backend_developer",
    "database_engineer",
    "debugging",
    "testing",
    "code_review",
    "security",
    "documentation",
    "deployment",
  ]),
  instruction: z.string().trim().min(3).max(4000),
  preferredProvider: z
    .enum([
      "gemini",
      "groq",
      "openrouter",
      "mistral",
      "cloudflare",
      "nvidia",
      "cohere",
      "ollama",
    ])
    .optional(),
  preferredModel: z.string().max(160).optional(),
  applyFiles: z.boolean().optional(),
});

export async function GET() {
  return handleApiRoute(async () => {
    await requireSession();
    return NextResponse.json({
      agents: Object.values(AGENT_PROFILES),
    });
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const body = await req.json();
    const parsed = agentRunSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "BAD_REQUEST",
        parsed.error.issues[0]?.message ?? "Invalid agent request.",
        400,
      );
    }

    const res = await invokeProjectAgentTask({
      userId: session.user.id,
      projectId,
      agentRole: parsed.data.agentRole as AgentRole,
      instruction: parsed.data.instruction,
      preferredProvider: parsed.data.preferredProvider,
      preferredModel: parsed.data.preferredModel,
      applyFiles: parsed.data.applyFiles,
    });

    return NextResponse.json(res);
  });
}
