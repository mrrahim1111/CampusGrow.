import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getLessonForStudent } from "@/server/services/learning-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ lessonId: string }> },
) {
  return handleApiRoute(async () => {
    await requireSession();
    const { lessonId } = await context.params;
    const lesson = await getLessonForStudent(lessonId);
    return NextResponse.json({ lesson });
  });
}
