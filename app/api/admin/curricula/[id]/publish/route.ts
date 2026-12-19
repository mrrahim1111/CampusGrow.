import { NextResponse } from "next/server";
import { requireAdminSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { adminPublishCurriculum } from "@/server/services/admin-service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireAdminSession();
    const { id } = await context.params;
    const result = await adminPublishCurriculum(session.user.id, id);
    return NextResponse.json(result);
  });
}
