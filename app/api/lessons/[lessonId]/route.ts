import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getLessonForStudent } from "@/server/services/learning-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ lessonId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { lessonId } = await context.params;
    const lesson = await getLessonForStudent(lessonId, session.user.id);
    return NextResponse.json({ lesson });
  });
}
