import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getUsageAndCreditsSummary } from "@/server/services/credit-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const summary = await getUsageAndCreditsSummary(session.user.id);
    return NextResponse.json(summary);
  });
}
