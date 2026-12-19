import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { createHubProject } from "@/server/services/project-hub-service";
import {
  createStudentProject,
  getStudentProjects,
} from "@/server/services/project-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const projects = await getStudentProjects(session.user.id);
    return NextResponse.json({ projects });
  });
}

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = (await req.json()) as Record<string, unknown>;
    const isHubPayload =
      Array.isArray(body.languages) ||
      Array.isArray(body.frameworks) ||
      Array.isArray(body.targetPlatforms) ||
      typeof body.creationMode === "string";
    const project = isHubPayload
      ? await createHubProject(session.user.id, body)
      : await createStudentProject(session.user.id, body);
    return NextResponse.json({ project }, { status: 201 });
  });
}
