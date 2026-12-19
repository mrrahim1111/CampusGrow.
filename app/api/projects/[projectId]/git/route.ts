import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { findOwnedProject } from "@/server/db/repositories/project-repository";
import { handleApiRoute } from "@/server/http/handler";
import { pushProjectSnapshotToGithub } from "@/server/services/version-service";

const gitPushSchema = z.object({
  repoName: z.string().trim().min(2).max(160),
  branch: z.string().trim().min(1).max(80).default("main"),
  commitMessage: z.string().trim().min(2).max(200).optional(),
  isPrivate: z.boolean().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const owned = await findOwnedProject(session.user.id, projectId);
    if (!owned) {
      throw new AppError("NOT_FOUND", "Project not found.", 404);
    }

    const body = await req.json();
    const parsed = gitPushSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "BAD_REQUEST",
        parsed.error.issues[0]?.message ?? "Invalid GitHub sync details.",
        400,
      );
    }

    const result = await pushProjectSnapshotToGithub({
      userId: session.user.id,
      projectId,
      ...parsed.data,
    });
    return NextResponse.json(result);
  });
}
