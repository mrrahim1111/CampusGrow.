import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { getOwnedMentorAttachmentContent } from "@/server/services/mentor-attachment-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ attachmentId: string }> },
) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { attachmentId } = await context.params;
    if (!attachmentId) {
      throw new AppError("BAD_REQUEST", "attachmentId is required.", 400);
    }
    const { row, buffer } = await getOwnedMentorAttachmentContent(
      session.user.id,
      attachmentId,
    );

    const safeFileName = row.fileName.replace(/["\r\n]/g, "_");
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": row.mimeType || "application/octet-stream",
        "Content-Disposition": `inline; filename="${safeFileName}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  });
}
