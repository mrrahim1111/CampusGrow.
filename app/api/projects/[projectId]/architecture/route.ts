import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  approveProjectArchitecture,
  generateProjectArchitecturePlan,
} from "@/server/services/project-hub-service";

const architectureActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate"),
    feedback: z.string().max(2000).optional(),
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
  }),
  z.object({
    action: z.literal("approve"),
    architectureId: z.string().uuid(),
  }),
]);

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const body = await req.json();
    const parsed = architectureActionSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Invalid architecture request.", 400);
    }

    if (parsed.data.action === "approve") {
      const architecture = await approveProjectArchitecture({
        userId: session.user.id,
        projectId,
        architectureId: parsed.data.architectureId,
      });
      return NextResponse.json({ architecture });
    }

    const result = await generateProjectArchitecturePlan({
      userId: session.user.id,
      projectId,
      feedback: parsed.data.feedback,
      preferredProvider: parsed.data.preferredProvider,
      preferredModel: parsed.data.preferredModel,
    });
    return NextResponse.json(result);
  });
}
