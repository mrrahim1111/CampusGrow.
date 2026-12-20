import { and, asc, desc, eq, gt, ilike, or, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  mentorConversations,
  mentorMessages,
  mentorPreferences,
  mentorUsageDaily,
  type MentorMessageAttachmentRef,
} from "@/server/db/schema";

export async function listUserConversations(userId: string, query?: string) {
  const db = getDb();
  const cleanQ = query?.trim();
  const whereClause = cleanQ
    ? and(
        eq(mentorConversations.userId, userId),
        or(
          ilike(mentorConversations.title, `%${cleanQ}%`),
          ilike(mentorConversations.selectedModel, `%${cleanQ}%`),
          ilike(mentorConversations.selectedProvider, `%${cleanQ}%`),
        ),
      )
    : eq(mentorConversations.userId, userId);

  return db
    .select()
    .from(mentorConversations)
    .where(whereClause)
    .orderBy(desc(mentorConversations.updatedAt))
    .limit(50);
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
    .limit(80);
}

export async function createConversation(data: {
  userId: string;
  title: string;
  mode: "career_guide" | "code_helper" | "quiz_me" | "voice";
  contextType: "general" | "lesson" | "project" | "role";
  contextId?: string;
  selectedProvider?: string;
  selectedModel?: string;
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
      selectedProvider: data.selectedProvider ?? null,
      selectedModel: data.selectedModel ?? null,
    })
    .returning();
  return conv!;
}

export async function updateOwnedConversation(
  userId: string,
  conversationId: string,
  patch: {
    title?: string;
    selectedProvider?: string | null;
    selectedModel?: string | null;
    summaryText?: string | null;
  },
) {
  const db = getDb();
  const [updated] = await db
    .update(mentorConversations)
    .set({
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.selectedProvider !== undefined
        ? { selectedProvider: patch.selectedProvider }
        : {}),
      ...(patch.selectedModel !== undefined
        ? { selectedModel: patch.selectedModel }
        : {}),
      ...(patch.summaryText !== undefined
        ? { summaryText: patch.summaryText }
        : {}),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(mentorConversations.id, conversationId),
        eq(mentorConversations.userId, userId),
      ),
    )
    .returning();
  return updated ?? null;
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

export async function deleteAllUserConversations(userId: string) {
  const db = getDb();
  const deleted = await db
    .delete(mentorConversations)
    .where(eq(mentorConversations.userId, userId))
    .returning({ id: mentorConversations.id });
  return deleted.length;
}

export async function appendMentorMessage(data: {
  conversationId: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  providerSlug?: string;
  modelId?: string;
  tokenCount?: number;
  attachmentsJson?: MentorMessageAttachmentRef[];
  parentMessageId?: string;
  status: "completed" | "failed" | "rate_limited" | "stopped";
}) {
  const db = getDb();
  const [msg] = await db.insert(mentorMessages).values(data).returning();
  await db
    .update(mentorConversations)
    .set({ updatedAt: new Date() })
    .where(eq(mentorConversations.id, data.conversationId));
  return msg!;
}

export async function updateOwnedMessageFeedback(
  userId: string,
  messageId: string,
  feedback: "up" | "down" | null,
) {
  const db = getDb();
  const [updated] = await db
    .update(mentorMessages)
    .set({ feedback, updatedAt: new Date() })
    .where(
      and(
        eq(mentorMessages.id, messageId),
        eq(mentorMessages.userId, userId),
      ),
    )
    .returning();
  return updated ?? null;
}

export async function editUserMessageAndTrimFollowing(params: {
  userId: string;
  conversationId: string;
  messageId: string;
  newContent: string;
}) {
  const db = getDb();
  const [target] = await db
    .select()
    .from(mentorMessages)
    .where(
      and(
        eq(mentorMessages.id, params.messageId),
        eq(mentorMessages.conversationId, params.conversationId),
        eq(mentorMessages.userId, params.userId),
      ),
    );
  if (!target || target.role !== "user") {
    return null;
  }

  await db
    .delete(mentorMessages)
    .where(
      and(
        eq(mentorMessages.conversationId, params.conversationId),
        eq(mentorMessages.userId, params.userId),
        gt(mentorMessages.createdAt, target.createdAt),
      ),
    );

  const [updated] = await db
    .update(mentorMessages)
    .set({ content: params.newContent, updatedAt: new Date() })
    .where(eq(mentorMessages.id, target.id))
    .returning();

  return updated ?? null;
}

export async function deleteLastAssistantMessagesAfterUser(params: {
  userId: string;
  conversationId: string;
}) {
  const rows = await listConversationMessages(
    params.userId,
    params.conversationId,
  );
  const reversedUser = [...rows].reverse().find((m) => m.role === "user");
  if (!reversedUser) return null;

  const db = getDb();
  await db
    .delete(mentorMessages)
    .where(
      and(
        eq(mentorMessages.conversationId, params.conversationId),
        eq(mentorMessages.userId, params.userId),
        gt(mentorMessages.createdAt, reversedUser.createdAt),
      ),
    );

  return reversedUser;
}

export async function getOrCreateMentorPreferences(userId: string) {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(mentorPreferences)
    .where(eq(mentorPreferences.userId, userId));
  if (existing) return existing;

  const [created] = await db
    .insert(mentorPreferences)
    .values({ userId })
    .onConflictDoNothing()
    .returning();
  if (created) return created;

  const [refetched] = await db
    .select()
    .from(mentorPreferences)
    .where(eq(mentorPreferences.userId, userId));
  return refetched!;
}

export async function upsertMentorPreferences(
  userId: string,
  patch: Partial<{
    defaultProvider: string | null;
    defaultModel: string | null;
    responseStyle: string;
    personalizedLearning: boolean;
    voiceName: string;
    voiceLanguage: string;
    autoDetectLanguage: boolean;
    speakingSpeed: string;
    conciseVoice: boolean;
    autoTranscription: boolean;
  }>,
) {
  await getOrCreateMentorPreferences(userId);
  const db = getDb();
  const [updated] = await db
    .update(mentorPreferences)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(mentorPreferences.userId, userId))
    .returning();
  return updated!;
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
