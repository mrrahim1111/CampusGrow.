import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireSession } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { bookmarks, learningActivity } from "@/server/db/schema";
import { handleApiRoute } from "@/server/http/handler";

const bookmarkSchema = z.object({
  targetType: z.enum(["role", "course", "lesson"]),
  targetId: z.string().min(1),
  title: z.string().min(1).max(200),
  href: z.string().min(1).max(300),
});

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const db = getDb();
    const [savedBookmarks, recentActivity] = await Promise.all([
      db
        .select()
        .from(bookmarks)
        .where(eq(bookmarks.userId, session.user.id))
        .orderBy(desc(bookmarks.createdAt)),
      db
        .select()
        .from(learningActivity)
        .where(eq(learningActivity.userId, session.user.id))
        .orderBy(desc(learningActivity.createdAt))
        .limit(15),
    ]);
    return NextResponse.json({
      bookmarks: savedBookmarks,
      recentActivity,
    });
  });
}

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const parsed = bookmarkSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Invalid bookmark payload.", 400);
    }

    const db = getDb();
    await db
      .insert(bookmarks)
      .values({
        userId: session.user.id,
        ...parsed.data,
      })
      .onConflictDoNothing();

    return NextResponse.json({ saved: true }, { status: 201 });
  });
}

export async function DELETE(req: Request) {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const { searchParams } = new URL(req.url);
    const targetType = searchParams.get("targetType");
    const targetId = searchParams.get("targetId");
    if (!targetType || !targetId) {
      throw new AppError("BAD_REQUEST", "Missing targetType or targetId.", 400);
    }

    const db = getDb();
    await db
      .delete(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, session.user.id),
          eq(bookmarks.targetType, targetType),
          eq(bookmarks.targetId, targetId),
        ),
      );
    return NextResponse.json({ deleted: true });
  });
}
