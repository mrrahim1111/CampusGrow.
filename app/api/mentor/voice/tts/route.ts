import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { routeNeuralSpeech } from "@/server/ai/router";
import { requireSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import { enforceDistributedRateLimit } from "@/server/security/rate-limit";

const ttsBodySchema = z.object({
  text: z.string().trim().min(1).max(1600),
  voiceName: z.enum(["Kore", "Puck", "Aoede"]).default("Kore"),
});

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    await enforceDistributedRateLimit(`mentor:tts:${session.user.id}`, 20, 60_000);

    const parsed = ttsBodySchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Invalid TTS payload.", 400);
    }

    const wavBuffer = await routeNeuralSpeech({
      text: parsed.data.text,
      voiceName: parsed.data.voiceName,
    });

    return new NextResponse(new Uint8Array(wavBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store",
      },
    });
  });
}
