import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { generateStudentProject } from "@/server/services/project-service";

export async function POST(
  req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const body = await req.json();
    const result = await generateStudentProject(
      session.user.id,
      projectId,
      body,
    );
    return NextResponse.json(result);
  });
}
