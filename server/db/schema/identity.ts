import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    role: text("role").notNull().default("student"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [check("users_role_check", sql`${t.role} IN ('student', 'admin')`)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [index("sessions_user_id_idx").on(t.userId)],
);

export const accounts = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("accounts_user_id_idx").on(t.userId),
    uniqueIndex("accounts_provider_account_uidx").on(
      t.providerId,
      t.accountId,
    ),
  ],
);

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [index("verifications_identifier_idx").on(t.identifier)],
);

export const profiles = pgTable(
  "profiles",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    dateOfBirth: date("date_of_birth", { mode: "string" }).notNull(),
    branch: text("branch").notNull(),
    college: text("college").notNull(),
    yearOfStudy: smallint("year_of_study").notNull(),
    semester: smallint("semester").notNull(),
    graduationYear: smallint("graduation_year"),
    skillsJson: jsonb("skills_json").$type<string[]>().notNull().default([]),
    interestsJson: jsonb("interests_json")
      .$type<string[]>()
      .notNull()
      .default([]),
    onboardingStep: text("onboarding_step").notNull().default("profile"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "profiles_year_check",
      sql`${t.yearOfStudy} >= 1 AND ${t.yearOfStudy} <= 6`,
    ),
    check(
      "profiles_semester_check",
      sql`${t.semester} >= 1 AND ${t.semester} <= 12`,
    ),
    check(
      "profiles_onboarding_step_check",
      sql`${t.onboardingStep} IN ('profile', 'role', 'completed')`,
    ),
  ],
);

export const userPreferences = pgTable(
  "user_preferences",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    theme: text("theme").notNull().default("system"),
    learningPace: text("learning_pace").notNull().default("steady"),
    emailNotifications: boolean("email_notifications").notNull().default(true),
    mentorHistoryEnabled: boolean("mentor_history_enabled")
      .notNull()
      .default(true),
    remindersEnabled: boolean("reminders_enabled").notNull().default(false),
    preferredStudyTime: text("preferred_study_time").notNull().default("19:00"),
    dailyStudyMinutes: smallint("daily_study_minutes").notNull().default(45),
    weeklyGoalHours: smallint("weekly_goal_hours").notNull().default(6),
    preferredStudyDaysJson: jsonb("preferred_study_days_json")
      .$type<string[]>()
      .notNull()
      .default(["Mon", "Wed", "Fri", "Sat"]),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "user_preferences_theme_check",
      sql`${t.theme} IN ('light', 'dark', 'system')`,
    ),
    check(
      "user_preferences_pace_check",
      sql`${t.learningPace} IN ('light', 'steady', 'intensive')`,
    ),
    check(
      "user_preferences_daily_minutes_check",
      sql`${t.dailyStudyMinutes} >= 10 AND ${t.dailyStudyMinutes} <= 360`,
    ),
    check(
      "user_preferences_weekly_hours_check",
      sql`${t.weeklyGoalHours} >= 1 AND ${t.weeklyGoalHours} <= 60`,
    ),
  ],
);

export const onboardingResponses = pgTable(
  "onboarding_responses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    interestsJson: jsonb("interests_json").$type<string[]>().notNull(),
    goalsJson: jsonb("goals_json").$type<string[]>().notNull(),
    discoveryAnswersJson: jsonb("discovery_answers_json").$type<
      Record<string, unknown>
    >(),
    consentToRetain: boolean("consent_to_retain").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("onboarding_responses_user_id_idx").on(t.userId)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("system"),
    title: text("title").notNull(),
    body: text("body").notNull(),
    href: text("href"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "notifications_kind_check",
      sql`${t.kind} IN ('milestone', 'roadmap', 'project', 'assessment', 'system')`,
    ),
    index("notifications_user_read_idx").on(t.userId, t.isRead, t.createdAt),
  ],
);
