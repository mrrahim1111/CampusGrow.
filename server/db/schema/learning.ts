import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./identity";

export const tracks = pgTable("tracks", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isPublished: boolean("is_published").notNull().default(false),
});

export const courses = pgTable(
  "courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    trackId: uuid("track_id")
      .notNull()
      .references(() => tracks.id, { onDelete: "restrict" }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    difficulty: text("difficulty").notNull().default("beginner"),
    estimatedMinutes: integer("estimated_minutes").notNull().default(60),
    objectivesJson: jsonb("objectives_json").$type<string[]>().default([]),
    skillsCoveredJson: jsonb("skills_covered_json").$type<string[]>().default([]),
    technologiesJson: jsonb("technologies_json").$type<string[]>().default([]),
    prerequisitesJson: jsonb("prerequisites_json").$type<string[]>().default([]),
    version: integer("version").notNull().default(1),
    status: text("status").notNull().default("published"),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(false),
  },
  (t) => [
    check(
      "courses_difficulty_check",
      sql`${t.difficulty} IN ('beginner', 'intermediate', 'advanced')`,
    ),
    check(
      "courses_status_check",
      sql`${t.status} IN ('draft', 'review', 'published', 'archived')`,
    ),
    index("courses_track_sort_idx").on(t.trackId, t.sortOrder),
  ],
);

export const subCourses = pgTable(
  "sub_courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    uniqueIndex("sub_courses_course_slug_uidx").on(t.courseId, t.slug),
    index("sub_courses_course_sort_idx").on(t.courseId, t.sortOrder),
  ],
);

export const modules = pgTable(
  "modules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "restrict" }),
    subCourseId: uuid("sub_course_id").references(() => subCourses.id, {
      onDelete: "set null",
    }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    uniqueIndex("modules_course_slug_uidx").on(t.courseId, t.slug),
    index("modules_course_sort_idx").on(t.courseId, t.sortOrder),
  ],
);

export const topics = pgTable(
  "topics",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    moduleId: uuid("module_id")
      .notNull()
      .references(() => modules.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    uniqueIndex("topics_module_slug_uidx").on(t.moduleId, t.slug),
    index("topics_module_sort_idx").on(t.moduleId, t.sortOrder),
  ],
);

export const lessons = pgTable(
  "lessons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    moduleId: uuid("module_id")
      .notNull()
      .references(() => modules.id, { onDelete: "restrict" }),
    topicId: uuid("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    currentVersionId: uuid("current_version_id").references(
      (): AnyPgColumn => lessonVersions.id,
      { onDelete: "set null" },
    ),
  },
  (t) => [
    uniqueIndex("lessons_module_slug_uidx").on(t.moduleId, t.slug),
    index("lessons_module_sort_idx").on(t.moduleId, t.sortOrder),
  ],
);

export interface LessonQuizQuestion {
  id: string;
  prompt: string;
  options: Array<{ key: string; label: string }>;
  correctOptionKey: string;
  explanation: string;
}

export interface LessonContentPayload {
  whatItIs?: string;
  whyItExists?: string;
  howItIsUsed?: string;
  conceptExplanation?: string;
  analogy: string;
  internalMechanics?: string;
  productionContext: string;
  learningObjectives?: string[];
  commonMistakes?: string[];
  bestPractices?: string[];
  keyTakeaways?: string[];
  practiceExercises?: string[];
  relatedTopics?: string[];
  estimatedMinutes?: number;
  codeExamples: Array<{ language: string; title: string; code: string }>;
  knowledgeCheck: LessonQuizQuestion[];
}

export const lessonVersions = pgTable(
  "lesson_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "restrict" }),
    versionNumber: integer("version_number").notNull(),
    contentJson: jsonb("content_json").$type<LessonContentPayload>().notNull(),
    isPublished: boolean("is_published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("lesson_versions_lesson_ver_uidx").on(
      t.lessonId,
      t.versionNumber,
    ),
  ],
);

export const lessonResources = pgTable(
  "lesson_resources",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    url: text("url"),
    notes: text("notes"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "lesson_resources_kind_check",
      sql`${t.kind} IN ('video', 'pdf', 'article', 'docs', 'flashcard', 'exercise')`,
    ),
    index("lesson_resources_lesson_idx").on(t.lessonId, t.sortOrder),
  ],
);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "restrict" }),
    lessonVersionId: uuid("lesson_version_id")
      .notNull()
      .references(() => lessonVersions.id, { onDelete: "restrict" }),
    status: text("status").notNull().default("not_started"),
    lastSectionIndex: integer("last_section_index").notNull().default(0),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "lesson_progress_status_check",
      sql`${t.status} IN ('not_started', 'in_progress', 'completed')`,
    ),
    uniqueIndex("lesson_progress_user_lesson_uidx").on(t.userId, t.lessonId),
    index("lesson_progress_user_updated_idx").on(t.userId, t.updatedAt),
  ],
);

export const quizAttempts = pgTable(
  "quiz_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "restrict" }),
    lessonVersionId: uuid("lesson_version_id")
      .notNull()
      .references(() => lessonVersions.id, { onDelete: "restrict" }),
    answersJson: jsonb("answers_json")
      .$type<Record<string, string>>()
      .notNull(),
    score: smallint("score").notNull(),
    totalQuestions: smallint("total_questions").notNull(),
    passed: boolean("passed").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("quiz_attempts_total_check", sql`${t.totalQuestions} = 5`),
    index("quiz_attempts_user_lesson_idx").on(t.userId, t.lessonId),
  ],
);

export const bookmarks = pgTable(
  "bookmarks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    title: text("title").notNull(),
    href: text("href").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "bookmarks_target_type_check",
      sql`${t.targetType} IN ('role', 'course', 'lesson')`,
    ),
    uniqueIndex("bookmarks_user_target_uidx").on(
      t.userId,
      t.targetType,
      t.targetId,
    ),
  ],
);

export const learningActivity = pgTable(
  "learning_activity",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    activityType: text("activity_type").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    title: text("title").notNull(),
    href: text("href").notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "learning_activity_duration_check",
      sql`${t.durationMinutes} >= 0 AND ${t.durationMinutes} <= 480`,
    ),
    index("learning_activity_user_created_idx").on(t.userId, t.createdAt),
  ],
);
