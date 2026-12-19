import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { selectTargetRole } from "@/server/services/career-service";

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const result = await selectTargetRole(session.user.id, body);
    return NextResponse.json(result);
  });
}
