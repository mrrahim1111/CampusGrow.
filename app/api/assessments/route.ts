import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  getAssessmentsForStudent,
  submitAssessmentAttempt,
} from "@/server/services/assessment-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const data = await getAssessmentsForStudent(session.user.id);
    return NextResponse.json(data);
  });
}

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const result = await submitAssessmentAttempt(session.user.id, body);
    return NextResponse.json(result);
  });
}
