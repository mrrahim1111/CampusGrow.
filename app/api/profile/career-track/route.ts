import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getStudentCareerTrack } from "@/server/services/career-track-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const track = await getStudentCareerTrack(
      session.user.id,
      session.user.email,
    );
    return NextResponse.json({ track });
  });
}
