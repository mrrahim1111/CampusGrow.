import { NextResponse } from "next/server";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  listUserNotifications,
  markNotificationsRead,
} from "@/server/services/notification-service";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const data = await listUserNotifications(session.user.id);
    return NextResponse.json(data);
  });
}

export async function PATCH(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const data = await markNotificationsRead(session.user.id, body);
    return NextResponse.json(data);
  });
}
