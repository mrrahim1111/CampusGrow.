import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireAdminSession } from "@/server/auth/session";
import { handleApiRoute } from "@/server/http/handler";
import {
  generateGeminiContentDraft,
  listContentDrafts,
  publishContentDraft,
} from "@/server/services/gemini-content-engine";

const generateDraftSchema = z.object({
  stage: z.enum([
    "curriculum_plan",
    "course",
    "module",
    "lesson",
    "tutorial",
    "reference",
    "challenge",
    "interview",
  ]),
  targetSlug: z.string().min(2).max(120),
  topic: z.string().min(2).max(200),
  technology: z.string().max(80).optional(),
  difficulty: z.enum(["easy", "medium", "hard", "beginner", "intermediate", "advanced"]).optional(),
  contextHint: z.string().max(500).optional(),
});

const publishSchema = z.object({
  draftId: z.string().uuid(),
});

export async function GET(req: Request) {
  return handleApiRoute(async () => {
    await requireAdminSession();
    const stage = new URL(req.url).searchParams.get("stage") ?? undefined;
    const drafts = await listContentDrafts(stage);
    return NextResponse.json({ drafts });
  });
}

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireAdminSession();
    const parsed = generateDraftSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new AppError(
        "BAD_REQUEST",
        parsed.error.issues[0]?.message ?? "Invalid Gemini generation input.",
        400,
      );
    }
    const draft = await generateGeminiContentDraft({
      actorUserId: session.user.id,
      ...parsed.data,
    });
    return NextResponse.json({ draft }, { status: 201 });
  });
}

export async function PATCH(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireAdminSession();
    const parsed = publishSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "draftId is required.", 400);
    }
    const published = await publishContentDraft({
      actorUserId: session.user.id,
      draftId: parsed.data.draftId,
    });
    return NextResponse.json({ draft: published });
  });
}
