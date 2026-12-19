import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  getMentorConversationDetail,
  getMentorConversations,
  removeMentorConversation,
  sendMentorMessage,
} from "@/server/services/mentor-service";

export async function GET(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");
    if (conversationId) {
      const detail = await getMentorConversationDetail(
        session.user.id,
        conversationId,
      );
      return NextResponse.json(detail);
    }
    const conversations = await getMentorConversations(session.user.id);
    return NextResponse.json({ conversations });
  });
}

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const result = await sendMentorMessage(session.user.id, body);
    return NextResponse.json(result);
  });
}

export async function DELETE(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");
    if (!conversationId) {
      throw new AppError("BAD_REQUEST", "conversationId is required.", 400);
    }
    const deleted = await removeMentorConversation(
      session.user.id,
      conversationId,
    );
    return NextResponse.json({ deletedId: deleted.id });
  });
}
