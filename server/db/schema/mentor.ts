import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./identity";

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
      sql`${t.mode} IN ('career_guide', 'code_helper', 'quiz_me')`,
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
    modelId: text("model_id"),
    tokenCount: integer("token_count"),
    status: text("status").notNull().default("completed"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("mentor_messages_role_check", sql`${t.role} IN ('user', 'assistant')`),
    check(
      "mentor_messages_status_check",
      sql`${t.status} IN ('completed', 'failed', 'rate_limited')`,
    ),
    index("mentor_messages_conv_created_idx").on(
      t.conversationId,
      t.createdAt,
    ),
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
