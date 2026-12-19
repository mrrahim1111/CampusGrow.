import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { submitLessonQuiz } from "@/server/services/learning-service";

export async function POST(
  req: Request,
  context: { params: Promise<{ lessonId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { lessonId } = await context.params;
    const body = await req.json();
    const result = await submitLessonQuiz(session.user.id, lessonId, body);
    return NextResponse.json(result);
  });
}
