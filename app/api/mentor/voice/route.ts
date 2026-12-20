import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import type { AiProviderSlug } from "@/server/ai/providers";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { handleVoiceTurn } from "@/server/services/mentor-service";

const MAX_AUDIO_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const contentType = req.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const audio = formData.get("audio");
      const transcriptText = String(formData.get("transcriptText") ?? "").trim();
      const conversationId =
        String(formData.get("conversationId") ?? "").trim() || undefined;
      const language =
        String(formData.get("language") ?? "").trim() || undefined;
      const providerSlug =
        (String(formData.get("providerSlug") ?? "").trim() as AiProviderSlug) ||
        undefined;
      const modelId = String(formData.get("modelId") ?? "").trim() || undefined;

      let audioBuffer: Buffer | undefined;
      let mimeType: string | undefined;

      if (audio instanceof File && audio.size > 0) {
        if (audio.size > MAX_AUDIO_BYTES) {
          throw new AppError(
            "BAD_REQUEST",
            "Voice clip exceeds 8 MB maximum size.",
            400,
          );
        }
        audioBuffer = Buffer.from(await audio.arrayBuffer());
        mimeType = audio.type || "audio/webm";
      }

      const result = await handleVoiceTurn({
        userId: session.user.id,
        audioBuffer,
        mimeType,
        transcriptText: transcriptText || undefined,
        conversationId,
        language,
        providerSlug,
        modelId,
      });

      return NextResponse.json(result);
    }

    const body = (await req.json()) as {
      transcriptText?: string;
      conversationId?: string;
      language?: string;
      providerSlug?: AiProviderSlug;
      modelId?: string;
    };

    const result = await handleVoiceTurn({
      userId: session.user.id,
      transcriptText: body.transcriptText,
      conversationId: body.conversationId,
      language: body.language,
      providerSlug: body.providerSlug,
      modelId: body.modelId,
    });
    return NextResponse.json(result);
  });
}
