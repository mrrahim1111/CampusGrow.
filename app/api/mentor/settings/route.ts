import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  getMentorSettingsState,
  updateMentorSettingsState,
} from "@/server/services/mentor-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const state = await getMentorSettingsState(session.user.id);
    return NextResponse.json(state);
  });
}

export async function PATCH(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const state = await updateMentorSettingsState(session.user.id, body);
    return NextResponse.json(state);
  });
}
