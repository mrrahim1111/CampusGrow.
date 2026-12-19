import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getStudentRoadmap } from "@/server/services/career-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const roadmap = await getStudentRoadmap(session.user.id);
    return NextResponse.json({ roadmap });
  });
}
