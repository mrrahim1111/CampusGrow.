import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  deleteOwnedMentorAttachment,
  uploadMentorAttachment,
} from "@/server/services/mentor-attachment-service";

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new AppError("BAD_REQUEST", "A valid file upload is required.", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const attachment = await uploadMentorAttachment({
      userId: session.user.id,
      fileName: file.name || "attachment.txt",
      mimeType: file.type || "application/octet-stream",
      buffer,
    });

    return NextResponse.json(
      {
        attachment: {
          id: attachment.id,
          fileName: attachment.fileName,
          kind: attachment.kind,
          mimeType: attachment.mimeType,
          sizeBytes: attachment.sizeBytes,
          extractedPreview: attachment.extractedText
            ? attachment.extractedText.slice(0, 200)
            : null,
        },
      },
      { status: 201 },
    );
  });
}

export async function DELETE(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    const attachmentId = searchParams.get("attachmentId");
    if (!attachmentId) {
      throw new AppError("BAD_REQUEST", "attachmentId is required.", 400);
    }
    const deleted = await deleteOwnedMentorAttachment(
      session.user.id,
      attachmentId,
    );
    return NextResponse.json({ deletedId: deleted.id });
  });
}
