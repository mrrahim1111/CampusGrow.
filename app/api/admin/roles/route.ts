import { NextResponse } from "next/server";
import { requireAdminSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { adminCreateRole } from "@/server/services/admin-service";

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireAdminSession();
    const body = await req.json();
    const role = await adminCreateRole(session.user.id, body);
    return NextResponse.json({ role }, { status: 201 });
  });
}
