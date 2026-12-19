import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getProjectPreviewBundle } from "@/server/services/project-hub-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ projectId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { projectId } = await context.params;
    const preview = await getProjectPreviewBundle(session.user.id, projectId);
    return NextResponse.json({ preview });
  });
}
