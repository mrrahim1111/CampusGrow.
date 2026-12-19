import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { duplicateStudentProject } from "@/server/services/project-service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const project = await duplicateStudentProject(session.user.id, projectId);
    return NextResponse.json({ project }, { status: 201 });
  });
}
