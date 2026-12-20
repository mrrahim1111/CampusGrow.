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
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./identity";
import { courses, lessons } from "./learning";

export const tutorialTracks = pgTable(
  "tutorial_tracks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    category: text("category").notNull().default("language"),
    summary: text("summary").notNull(),
    prerequisitesJson: jsonb("prerequisites_json").$type<string[]>().default([]),
    tocJson: jsonb("toc_json")
      .$type<Array<{ slug: string; title: string; summary: string; lessonId?: string }>>()
      .default([]),
    runnableRuntime: text("runnable_runtime").notNull().default("reference_only"),
    courseId: uuid("course_id").references(() => courses.id, {
      onDelete: "set null",
    }),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      "tutorial_tracks_runtime_check",
      sql`${t.runnableRuntime} IN ('node22', 'python312', 'html_preview', 'reference_only')`,
    ),
    index("tutorial_tracks_cat_sort_idx").on(t.category, t.sortOrder),
  ],
);

export const programmingReferences = pgTable(
  "programming_references",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    technologySlug: text("technology_slug").notNull(),
    technologyName: text("technology_name").notNull(),
    category: text("category").notNull(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    syntaxSignature: text("syntax_signature").notNull(),
    description: text("description").notNull(),
    exampleCode: text("example_code").notNull(),
    runnableRuntime: text("runnable_runtime").notNull().default("none"),
    notes: text("notes").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      "programming_refs_runtime_check",
      sql`${t.runnableRuntime} IN ('node22', 'python312', 'html_preview', 'none')`,
    ),
    index("programming_refs_tech_cat_idx").on(t.technologySlug, t.category),
  ],
);

export const codingChallenges = pgTable(
  "coding_challenges",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    category: text("category").notNull().default("dsa"),
    dsaTopicSlug: text("dsa_topic_slug").notNull().default("arrays"),
    difficulty: text("difficulty").notNull().default("easy"),
    problemStatement: text("problem_statement").notNull(),
    inputFormat: text("input_format").notNull(),
    outputFormat: text("output_format").notNull(),
    constraintsText: text("constraints_text").notNull(),
    examplesJson: jsonb("examples_json")
      .$type<Array<{ input: string; output: string; explanation?: string }>>()
      .default([]),
    starterCodeJson: jsonb("starter_code_json")
      .$type<{ python312?: string; node22?: string }>()
      .default({}),
    solutionCodeJson: jsonb("solution_code_json")
      .$type<{ python312?: string; node22?: string }>()
      .default({}),
    complexityAnalysis: text("complexity_analysis").notNull().default(""),
    hintsJson: jsonb("hints_json").$type<string[]>().default([]),
    tagsJson: jsonb("tags_json").$type<string[]>().default([]),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      "coding_challenges_cat_check",
      sql`${t.category} IN ('dsa', 'language', 'interview', 'debugging')`,
    ),
    check(
      "coding_challenges_diff_check",
      sql`${t.difficulty} IN ('easy', 'medium', 'hard')`,
    ),
    index("coding_challenges_topic_diff_idx").on(t.dsaTopicSlug, t.difficulty),
  ],
);

export const challengeTestCases = pgTable(
  "challenge_test_cases",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => codingChallenges.id, { onDelete: "cascade" }),
    inputPayload: text("input_payload").notNull().default(""),
    expectedStdout: text("expected_stdout").notNull(),
    description: text("description").notNull().default("Standard case"),
    isHidden: boolean("is_hidden").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("challenge_test_cases_chal_idx").on(t.challengeId, t.sortOrder)],
);

export const challengeSubmissions = pgTable(
  "challenge_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    challengeId: uuid("challenge_id")
      .notNull()
      .references(() => codingChallenges.id, { onDelete: "cascade" }),
    runtime: text("runtime").notNull(),
    code: text("code").notNull(),
    status: text("status").notNull(),
    passedCases: smallint("passed_cases").notNull().default(0),
    totalCases: smallint("total_cases").notNull().default(0),
    resultsJson: jsonb("results_json")
      .$type<
        Array<{
          caseId: string;
          isHidden: boolean;
          passed: boolean;
          actualStdout?: string;
          expectedStdout?: string;
          stderr?: string;
        }>
      >()
      .default([]),
    durationMs: integer("duration_ms").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      "challenge_submissions_status_check",
      sql`${t.status} IN ('passed', 'failed', 'error', 'timed_out')`,
    ),
    index("challenge_submissions_user_idx").on(t.userId, t.challengeId, t.createdAt),
  ],
);

export const interactiveExercises = pgTable(
  "interactive_exercises",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    lessonId: uuid("lesson_id").references(() => lessons.id, {
      onDelete: "set null",
    }),
    tutorialSlug: text("tutorial_slug").notNull().default("general"),
    exerciseType: text("exercise_type").notNull().default("output_prediction"),
    difficulty: text("difficulty").notNull().default("easy"),
    prompt: text("prompt").notNull(),
    codeSnippet: text("code_snippet").notNull().default(""),
    optionsJson: jsonb("options_json").$type<string[]>().default([]),
    correctAnswer: text("correct_answer").notNull(),
    hint: text("hint").notNull().default(""),
    explanation: text("explanation").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
  },
  (t) => [
    check(
      "interactive_exercises_type_check",
      sql`${t.exerciseType} IN ('output_prediction', 'fill_blank', 'debug_fix', 'mcq')`,
    ),
    index("interactive_exercises_tut_idx").on(t.tutorialSlug, t.sortOrder),
  ],
);

export const exerciseSubmissions = pgTable(
  "exercise_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    exerciseId: uuid("exercise_id")
      .notNull()
      .references(() => interactiveExercises.id, { onDelete: "cascade" }),
    submittedAnswer: text("submitted_answer").notNull(),
    isCorrect: boolean("is_correct").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("exercise_submissions_user_idx").on(t.userId, t.exerciseId)],
);

export const interviewQuestions = pgTable(
  "interview_questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    domainSlug: text("domain_slug").notNull(),
    domainName: text("domain_name").notNull(),
    difficulty: text("difficulty").notNull().default("medium"),
    question: text("question").notNull(),
    answerSummary: text("answer_summary").notNull(),
    keyPointsJson: jsonb("key_points_json").$type<string[]>().default([]),
    codeExample: text("code_example"),
    followUpsJson: jsonb("follow_ups_json").$type<string[]>().default([]),
    tagsJson: jsonb("tags_json").$type<string[]>().default([]),
    sortOrder: integer("sort_order").notNull().default(0),
    isPublished: boolean("is_published").notNull().default(true),
  },
  (t) => [index("interview_questions_domain_idx").on(t.domainSlug, t.difficulty)],
);

export const contentDrafts = pgTable(
  "content_drafts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stage: text("stage").notNull(),
    targetSlug: text("target_slug").notNull(),
    title: text("title").notNull(),
    status: text("status").notNull().default("draft"),
    modelId: text("model_id").notNull(),
    payloadJson: jsonb("payload_json").$type<Record<string, unknown>>().notNull(),
    validationReportJson: jsonb("validation_report_json")
      .$type<{ valid: boolean; warnings: string[]; errors: string[] }>()
      .default({ valid: false, warnings: [], errors: [] }),
    versionNumber: integer("version_number").notNull().default(1),
    actorUserId: text("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    approvedByUserId: text("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "content_drafts_stage_check",
      sql`${t.stage} IN ('curriculum_plan', 'course', 'module', 'lesson', 'tutorial', 'reference', 'challenge', 'interview')`,
    ),
    check(
      "content_drafts_status_check",
      sql`${t.status} IN ('draft', 'validated', 'approved', 'published', 'rejected')`,
    ),
    index("content_drafts_stage_status_idx").on(t.stage, t.status),
  ],
);
