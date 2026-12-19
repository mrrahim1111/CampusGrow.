import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { runProjectAutomatedTests } from "@/server/services/project-hub-service";

const testRunSchema = z.object({
  command: z.string().trim().max(300).optional(),
  autoDebugOnFailure: z.boolean().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = testRunSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Invalid test run request.", 400);
    }

    const result = await runProjectAutomatedTests({
      userId: session.user.id,
      projectId,
      command: parsed.data.command,
      autoDebugOnFailure: parsed.data.autoDebugOnFailure ?? true,
    });
    return NextResponse.json(result);
  });
}
