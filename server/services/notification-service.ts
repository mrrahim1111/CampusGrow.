import { and, desc, eq } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import { notificationsPatchSchema } from "@/lib/validation/schemas";
import { getDb } from "@/server/db";
import { notifications } from "@/server/db/schema";

export async function listUserNotifications(userId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(30);

  return {
    notifications: rows,
    unreadCount: rows.filter((r) => !r.isRead).length,
  };
}

export async function createNotification(data: {
  userId: string;
  kind: "milestone" | "roadmap" | "project" | "assessment" | "system";
  title: string;
  body: string;
  href?: string;
}) {
  const db = getDb();
  const [created] = await db
    .insert(notifications)
    .values({
      userId: data.userId,
      kind: data.kind,
      title: data.title,
      body: data.body,
      href: data.href ?? null,
    })
    .returning();
  return created!;
}

export async function markNotificationsRead(userId: string, input: unknown) {
  const parsed = notificationsPatchSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError("BAD_REQUEST", "Invalid notification update.", 400);
  }

  const db = getDb();
  if (parsed.data.markAll) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));
  } else if (parsed.data.notificationId) {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(notifications.id, parsed.data.notificationId),
          eq(notifications.userId, userId),
        ),
      );
  }

  return listUserNotifications(userId);
}
