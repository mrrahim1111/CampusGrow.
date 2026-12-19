import { sql } from "drizzle-orm";
import {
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
import { careerRoles } from "./careers";
import { users } from "./identity";
import { courses } from "./learning";

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    templateSlug: text("template_slug"),
    runtime: text("runtime").notNull().default("node22"),
    stackJson: jsonb("stack_json")
      .$type<{
        targetPlatform?: string;
        languages?: string[];
        frameworks?: string[];
        databases?: string[];
        aiIntegrations?: string[];
        devops?: string[];
      }>()
      .default({}),
    repoUrl: text("repo_url"),
    defaultBranch: text("default_branch").notNull().default("main"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    status: text("status").notNull().default("draft"),
    version: integer("version").notNull().default(1),
    storagePrefix: text("storage_prefix").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("projects_version_check", sql`${t.version} >= 1`),
    check(
      "projects_status_check",
      sql`${t.status} IN ('draft', 'queued', 'generating', 'generated', 'installing', 'build_passed', 'tests_passed', 'running', 'failed')`,
    ),
    index("projects_user_updated_idx").on(t.userId, t.updatedAt),
  ],
);

export const projectFiles = pgTable(
  "project_files",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    path: text("path").notNull(),
    mimeType: text("mime_type").notNull().default("text/plain"),
    storageKey: text("storage_key").notNull(),
    contentText: text("content_text"),
    sizeBytes: integer("size_bytes").notNull().default(0),
    sha256: text("sha256").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("project_files_project_path_uidx").on(t.projectId, t.path)],
);

export const generationJobs = pgTable(
  "generation_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    status: text("status").notNull().default("queued"),
    prompt: text("prompt"),
    modelId: text("model_id"),
    summary: text("summary"),
    errorMessage: text("error_message"),
    attempts: smallint("attempts").notNull().default(0),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "generation_jobs_status_check",
      sql`${t.status} IN ('queued', 'running', 'succeeded', 'failed', 'canceled')`,
    ),
    index("generation_jobs_project_created_idx").on(t.projectId, t.createdAt),
  ],
);

export const executionRuns = pgTable(
  "execution_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").references(() => projects.id, {
      onDelete: "cascade",
    }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    runtime: text("runtime").notNull(),
    status: text("status").notNull().default("queued"),
    exitCode: integer("exit_code"),
    stdoutExcerpt: text("stdout_excerpt"),
    stderrExcerpt: text("stderr_excerpt"),
    logStorageKey: text("log_storage_key"),
    durationMs: integer("duration_ms"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "execution_runs_kind_check",
      sql`${t.kind} IN ('practice', 'install', 'build', 'test', 'run')`,
    ),
    check(
      "execution_runs_status_check",
      sql`${t.status} IN ('queued', 'running', 'passed', 'failed', 'timed_out', 'canceled')`,
    ),
    index("execution_runs_project_created_idx").on(t.projectId, t.createdAt),
    index("execution_runs_user_created_idx").on(t.userId, t.createdAt),
  ],
);

export const projectTemplates = pgTable(
  "project_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    difficulty: text("difficulty").notNull().default("beginner"),
    problemStatement: text("problem_statement").notNull(),
    description: text("description").notNull(),
    outcomesJson: jsonb("outcomes_json").$type<string[]>().default([]),
    technologiesJson: jsonb("technologies_json").$type<string[]>().default([]),
    milestonesJson: jsonb("milestones_json").$type<string[]>().default([]),
    evaluationCriteriaJson: jsonb("evaluation_criteria_json")
      .$type<string[]>()
      .default([]),
    courseId: uuid("course_id").references(() => courses.id, {
      onDelete: "set null",
    }),
    roleId: uuid("role_id").references(() => careerRoles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "project_templates_difficulty_check",
      sql`${t.difficulty} IN ('beginner', 'intermediate', 'advanced', 'professional')`,
    ),
  ],
);

export const projectSubmissions = pgTable(
  "project_submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    templateId: uuid("template_id")
      .notNull()
      .references(() => projectTemplates.id, { onDelete: "cascade" }),
    submissionUrl: text("submission_url"),
    notes: text("notes").notNull(),
    status: text("status").notNull().default("submitted"),
    score: smallint("score"),
    feedback: text("feedback"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "project_submissions_status_check",
      sql`${t.status} IN ('submitted', 'evaluated')`,
    ),
    index("project_submissions_user_idx").on(t.userId, t.createdAt),
  ],
);
