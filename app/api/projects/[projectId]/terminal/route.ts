import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { executeProjectTerminalCommand } from "@/server/services/project-hub-service";

const terminalCommandSchema = z.object({
  command: z.string().trim().min(1).max(1000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const body = await req.json();
    const parsed = terminalCommandSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Valid command is required.", 400);
    }

    const output = await executeProjectTerminalCommand({
      userId: session.user.id,
      projectId,
      command: parsed.data.command,
    });
    return NextResponse.json(output);
  });
}
