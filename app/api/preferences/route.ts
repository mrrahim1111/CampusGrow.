import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  getStudentPreferences,
  updateStudentPreferences,
} from "@/server/services/profile-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const preferences = await getStudentPreferences(session.user.id);
    return NextResponse.json({ preferences });
  });
}

export async function PATCH(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const preferences = await updateStudentPreferences(session.user.id, body);
    return NextResponse.json({ preferences });
  });
}
