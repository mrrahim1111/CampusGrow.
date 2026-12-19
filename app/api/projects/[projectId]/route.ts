import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getProjectHubWorkspace } from "@/server/services/project-hub-service";
import {
  removeStudentProject,
  updateStudentProject,
} from "@/server/services/project-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const detail = await getProjectHubWorkspace(session.user.id, projectId);
    return NextResponse.json(detail);
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const body = await req.json();
    const project = await updateStudentProject(session.user.id, projectId, body);
    return NextResponse.json({ project });
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const deleted = await removeStudentProject(session.user.id, projectId);
    return NextResponse.json({ deletedId: deleted.id });
  });
}
