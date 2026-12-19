import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  getStudentProgress,
  saveStudentProgress,
} from "@/server/services/learning-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const progress = await getStudentProgress(session.user.id);
    return NextResponse.json({ progress });
  });
}

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const progress = await saveStudentProgress(session.user.id, body);
    return NextResponse.json({ progress });
  });
}
