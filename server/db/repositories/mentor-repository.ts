import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  mentorConversations,
  mentorMessages,
  mentorUsageDaily,
} from "@/server/db/schema";

export async function listUserConversations(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(mentorConversations)
    .where(eq(mentorConversations.userId, userId))
    .orderBy(desc(mentorConversations.updatedAt))
    .limit(30);
}

export async function findOwnedConversation(
  userId: string,
  conversationId: string,
) {
  const db = getDb();
  const [conv] = await db
    .select()
    .from(mentorConversations)
    .where(
      and(
        eq(mentorConversations.id, conversationId),
        eq(mentorConversations.userId, userId),
      ),
    );
  return conv ?? null;
}

export async function listConversationMessages(
  userId: string,
  conversationId: string,
) {
  const db = getDb();
  return db
    .select()
    .from(mentorMessages)
    .where(
      and(
        eq(mentorMessages.conversationId, conversationId),
        eq(mentorMessages.userId, userId),
      ),
    )
    .orderBy(asc(mentorMessages.createdAt))
    .limit(50);
}

export async function createConversation(data: {
  userId: string;
  title: string;
  mode: "career_guide" | "code_helper" | "quiz_me";
  contextType: "general" | "lesson" | "project" | "role";
  contextId?: string;
}) {
  const db = getDb();
  const [conv] = await db
    .insert(mentorConversations)
    .values({
      userId: data.userId,
      title: data.title,
      mode: data.mode,
      contextType: data.contextType,
      contextId: data.contextId ?? null,
    })
    .returning();
  return conv!;
}

export async function deleteOwnedConversation(
  userId: string,
  conversationId: string,
) {
  const db = getDb();
  const [deleted] = await db
    .delete(mentorConversations)
    .where(
      and(
        eq(mentorConversations.id, conversationId),
        eq(mentorConversations.userId, userId),
      ),
    )
    .returning();
  return deleted ?? null;
}

export async function appendMentorMessage(data: {
  conversationId: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  modelId?: string;
  tokenCount?: number;
  status: "completed" | "failed" | "rate_limited";
}) {
  const db = getDb();
  const [msg] = await db.insert(mentorMessages).values(data).returning();
  await db
    .update(mentorConversations)
    .set({ updatedAt: new Date() })
    .where(eq(mentorConversations.id, data.conversationId));
  return msg!;
}

export async function getDailyMentorUsage(userId: string, usageDate: string) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(mentorUsageDaily)
    .where(
      and(
        eq(mentorUsageDaily.userId, userId),
        eq(mentorUsageDaily.usageDate, usageDate),
      ),
    );
  return row ?? null;
}

export async function incrementDailyMentorUsage(
  userId: string,
  usageDate: string,
  tokens: number,
) {
  const db = getDb();
  await db
    .insert(mentorUsageDaily)
    .values({
      userId,
      usageDate,
      requestCount: 1,
      tokenCount: tokens,
    })
    .onConflictDoUpdate({
      target: [mentorUsageDaily.userId, mentorUsageDaily.usageDate],
      set: {
        requestCount: sql`${mentorUsageDaily.requestCount} + 1`,
        tokenCount: sql`${mentorUsageDaily.tokenCount} + ${tokens}`,
      },
    });
}
