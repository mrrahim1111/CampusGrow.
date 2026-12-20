import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  clearAllMentorConversations,
  getMentorConversationDetail,
  getMentorConversations,
  removeMentorConversation,
  renameMentorConversation,
  sendMentorMessage,
  setMentorMessageFeedback,
  streamMentorChat,
} from "@/server/services/mentor-service";

export async function GET(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");
    const q = searchParams.get("q") ?? undefined;
    if (conversationId) {
      const detail = await getMentorConversationDetail(
        session.user.id,
        conversationId,
      );
      return NextResponse.json(detail);
    }
    const conversations = await getMentorConversations(session.user.id, q);
    return NextResponse.json({ conversations });
  });
}

export async function POST(req: Request) {
  const { searchParams } = new URL(req.url);
  const wantStream = searchParams.get("stream") === "1";

  if (!wantStream) {
    return handleApiRoute(async () => {
      const session = await requireSession();
      const body = await req.json();
      const result = await sendMentorMessage(session.user.id, body);
      return NextResponse.json(result);
    });
  }

  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = await req.json();
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const pushEvent = (payload: unknown) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
          );
        };

        try {
          for await (const event of streamMentorChat({
            userId: session.user.id,
            input: body,
            signal: req.signal,
          })) {
            pushEvent(event);
          }
        } catch (err) {
          pushEvent({
            type: "error",
            errorMessage:
              err instanceof AppError
                ? err.message
                : "AI Mentor stream interrupted.",
          });
        } finally {
          controller.close();
        }
      },
    });

    return new NextResponse(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  });
}

export async function PATCH(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const body = (await req.json()) as Record<string, unknown>;
    if (body.action === "feedback") {
      const updated = await setMentorMessageFeedback(session.user.id, body);
      return NextResponse.json({ message: updated });
    }
    const conversation = await renameMentorConversation(session.user.id, body);
    return NextResponse.json({ conversation });
  });
}

export async function DELETE(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    if (searchParams.get("all") === "1") {
      const res = await clearAllMentorConversations(session.user.id);
      return NextResponse.json(res);
    }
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
