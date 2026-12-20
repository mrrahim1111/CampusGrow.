import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./identity";

export interface MentorMessageAttachmentRef {
  id: string;
  fileName: string;
  kind: "image" | "pdf" | "document" | "code";
  mimeType: string;
  sizeBytes: number;
}

export const mentorConversations = pgTable(
  "mentor_conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    mode: text("mode").notNull().default("career_guide"),
    contextType: text("context_type").notNull().default("general"),
    contextId: uuid("context_id"),
    selectedProvider: text("selected_provider"),
    selectedModel: text("selected_model"),
    summaryText: text("summary_text"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "mentor_conversations_mode_check",
      sql`${t.mode} IN ('career_guide', 'code_helper', 'quiz_me', 'voice')`,
    ),
    check(
      "mentor_conversations_ctx_check",
      sql`${t.contextType} IN ('general', 'lesson', 'project', 'role')`,
    ),
    index("mentor_conversations_user_updated_idx").on(t.userId, t.updatedAt),
  ],
);

export const mentorMessages = pgTable(
  "mentor_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => mentorConversations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    providerSlug: text("provider_slug"),
    modelId: text("model_id"),
    tokenCount: integer("token_count"),
    attachmentsJson: jsonb("attachments_json")
      .$type<MentorMessageAttachmentRef[]>()
      .default([]),
    feedback: text("feedback"),
    parentMessageId: uuid("parent_message_id"),
    status: text("status").notNull().default("completed"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("mentor_messages_role_check", sql`${t.role} IN ('user', 'assistant')`),
    check(
      "mentor_messages_status_check",
      sql`${t.status} IN ('completed', 'failed', 'rate_limited', 'stopped')`,
    ),
    check(
      "mentor_messages_feedback_check",
      sql`${t.feedback} IS NULL OR ${t.feedback} IN ('up', 'down')`,
    ),
    index("mentor_messages_conv_created_idx").on(
      t.conversationId,
      t.createdAt,
    ),
  ],
);

export const mentorAttachments = pgTable(
  "mentor_attachments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    conversationId: uuid("conversation_id").references(
      () => mentorConversations.id,
      { onDelete: "set null" },
    ),
    fileName: text("file_name").notNull(),
    kind: text("kind").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    storageKey: text("storage_key").notNull(),
    extractedText: text("extracted_text"),
    sha256: text("sha256").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "mentor_attachments_kind_check",
      sql`${t.kind} IN ('image', 'pdf', 'document', 'code')`,
    ),
    index("mentor_attachments_user_created_idx").on(t.userId, t.createdAt),
  ],
);

export const mentorPreferences = pgTable("mentor_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  defaultProvider: text("default_provider"),
  defaultModel: text("default_model"),
  responseStyle: text("response_style").notNull().default("balanced"),
  personalizedLearning: boolean("personalized_learning").notNull().default(true),
  voiceName: text("voice_name").notNull().default("Kore"),
  voiceLanguage: text("voice_language").notNull().default("en"),
  autoDetectLanguage: boolean("auto_detect_language").notNull().default(true),
  speakingSpeed: text("speaking_speed").notNull().default("1.0"),
  conciseVoice: boolean("concise_voice").notNull().default(true),
  autoTranscription: boolean("auto_transcription").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const creditAccounts = pgTable("credit_accounts", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  balance: integer("balance").notNull().default(4000),
  monthlyAllocation: integer("monthly_allocation").notNull().default(4000),
  usedThisMonth: integer("used_this_month").notNull().default(0),
  dailyUsed: integer("daily_used").notNull().default(0),
  dailyLimit: integer("daily_limit").notNull().default(300),
  lastResetDate: date("last_reset_date", { mode: "string" }).notNull(),
  cycleResetAt: timestamp("cycle_reset_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const creditTransactions = pgTable(
  "credit_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    feature: text("feature").notNull(),
    providerSlug: text("provider_slug"),
    modelId: text("model_id"),
    delta: integer("delta").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    description: text("description").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "credit_transactions_feature_check",
      sql`${t.feature} IN ('text', 'voice', 'attachment', 'allocation')`,
    ),
    index("credit_transactions_user_created_idx").on(t.userId, t.createdAt),
  ],
);

export const mentorUsageDaily = pgTable(
  "mentor_usage_daily",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    usageDate: date("usage_date", { mode: "string" }).notNull(),
    requestCount: integer("request_count").notNull().default(0),
    tokenCount: integer("token_count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.usageDate] })],
);
