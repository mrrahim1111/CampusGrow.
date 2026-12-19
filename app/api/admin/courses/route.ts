import { NextResponse } from "next/server";
import { requireAdminSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { adminCreateCourse } from "@/server/services/admin-service";

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireAdminSession();
    const body = await req.json();
    const course = await adminCreateCourse(session.user.id, body);
    return NextResponse.json({ course }, { status: 201 });
  });
}
