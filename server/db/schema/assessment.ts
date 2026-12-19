import { sql } from "drizzle-orm";
import {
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
import { courses, lessons } from "./learning";

export const assessmentDefinitions = pgTable(
  "assessment_definitions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    kind: text("kind").notNull(),
    courseId: uuid("course_id").references(() => courses.id, {
      onDelete: "set null",
    }),
    passingScore: smallint("passing_score").notNull().default(70),
    timeLimitSeconds: integer("time_limit_seconds"),
    isPublished: boolean("is_published").notNull().default(false),
  },
  (t) => [
    check(
      "assessment_definitions_kind_check",
      sql`${t.kind} IN ('diagnostic', 'topic', 'module', 'course', 'level', 'readiness')`,
    ),
  ],
);

export const assessmentQuestions = pgTable(
  "assessment_questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    assessmentId: uuid("assessment_id")
      .notNull()
      .references(() => assessmentDefinitions.id, { onDelete: "cascade" }),
    questionType: text("question_type").notNull().default("mcq"),
    prompt: text("prompt").notNull(),
    optionsJson: jsonb("options_json")
      .$type<Array<{ key: string; label: string }>>()
      .notNull(),
    correctOptionKey: text("correct_option_key").notNull(),
    acceptedAnswersJson: jsonb("accepted_answers_json").$type<string[]>().default([]),
    explanation: text("explanation").notNull(),
    relatedLessonId: uuid("related_lesson_id").references(() => lessons.id, {
      onDelete: "set null",
    }),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [
    check(
      "assessment_questions_type_check",
      sql`${t.questionType} IN ('mcq', 'multi_select', 'true_false', 'short_answer', 'coding')`,
    ),
    index("assessment_questions_assessment_sort_idx").on(
      t.assessmentId,
      t.sortOrder,
    ),
  ],
);

export const assessmentAttempts = pgTable(
  "assessment_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    assessmentId: uuid("assessment_id")
      .notNull()
      .references(() => assessmentDefinitions.id, { onDelete: "restrict" }),
    status: text("status").notNull().default("in_progress"),
    score: smallint("score"),
    maxScore: smallint("max_score"),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    scoredAt: timestamp("scored_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "assessment_attempts_status_check",
      sql`${t.status} IN ('in_progress', 'submitted', 'scored', 'abandoned')`,
    ),
    index("assessment_attempts_user_started_idx").on(t.userId, t.startedAt),
  ],
);

export const assessmentAnswers = pgTable(
  "assessment_answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => assessmentAttempts.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => assessmentQuestions.id, { onDelete: "restrict" }),
    selectedOptionKey: text("selected_option_key").notNull(),
    isCorrect: boolean("is_correct"),
    answeredAt: timestamp("answered_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("assessment_answers_attempt_question_uidx").on(
      t.attemptId,
      t.questionId,
    ),
  ],
);
