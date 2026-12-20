import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getLearningPlatformHub } from "@/server/services/learning-practice-service";

export async function GET(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession().catch(() => null);
    const { searchParams } = new URL(req.url);
    const hub = await getLearningPlatformHub({
      userId: session?.user.id,
      q: searchParams.get("q") ?? undefined,
      technology: searchParams.get("technology") ?? undefined,
      difficulty: searchParams.get("difficulty") ?? undefined,
      category: searchParams.get("category") ?? undefined,
    });
    return NextResponse.json(hub);
  });
}
