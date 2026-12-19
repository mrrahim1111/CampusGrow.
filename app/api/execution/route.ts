import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  getStudentExecutions,
  runCodeExecution,
} from "@/server/services/project-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const runs = await getStudentExecutions(session.user.id);
    return NextResponse.json({ runs });
  });
}

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const run = await runCodeExecution(session.user.id, body);
    return NextResponse.json({ run });
  });
}
