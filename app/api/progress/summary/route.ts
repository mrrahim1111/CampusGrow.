import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getProgressSummary } from "@/server/services/learning-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const summary = await getProgressSummary(session.user.id);
    return NextResponse.json(summary);
  });
}
