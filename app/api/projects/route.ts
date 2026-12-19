import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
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
    const body = await req.json();
    const project = await createStudentProject(session.user.id, body);
    return NextResponse.json({ project }, { status: 201 });
  });
}
