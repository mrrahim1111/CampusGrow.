import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { evaluateCodingChallengeSubmission } from "@/server/services/learning-practice-service";

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const evaluation = await evaluateCodingChallengeSubmission({
      userId: session.user.id,
      input: body,
    });
    return NextResponse.json(evaluation);
  });
}
