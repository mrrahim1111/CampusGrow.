import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getStudentSkillIntelligence } from "@/server/services/skill-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const data = await getStudentSkillIntelligence(session.user.id);
    return NextResponse.json(data);
  });
}
