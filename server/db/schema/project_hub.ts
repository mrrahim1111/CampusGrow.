import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./identity";
import { executionRuns, projects } from "./projects";

export interface StackRecommendation {
  category: string;
  choice: string;
  reason: string;
}

export interface ProjectVersionSnapshotFile {
  path: string;
  sha256: string;
  sizeBytes: number;
  content: string;
}

export interface ProjectVersionDiffEntry {
  path: string;
  change: "added" | "modified" | "deleted";
  linesAdded: number;
  linesRemoved: number;
}

export const projectRequirements = pgTable(
  "project_requirements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    ideaSummary: text("idea_summary").notNull(),
    targetPlatformsJson: jsonb("target_platforms_json").$type<string[]>().default([]),
    languagesJson: jsonb("languages_json").$type<string[]>().default([]),
    frameworksJson: jsonb("frameworks_json").$type<string[]>().default([]),
    databasesJson: jsonb("databases_json").$type<string[]>().default([]),
    aiIntegrationsJson: jsonb("ai_integrations_json").$type<string[]>().default([]),
    functionalRequirementsJson: jsonb("functional_requirements_json")
      .$type<string[]>()
      .default([]),
    clarificationsJson: jsonb("clarifications_json")
      .$type<Array<{ question: string; answer?: string }>>()
      .default([]),
    status: text("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("project_requirements_project_uidx").on(t.projectId),
    index("project_requirements_user_idx").on(t.userId, t.updatedAt),
  ],
);

export const projectArchitectures = pgTable(
  "project_architectures",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    version: integer("version").notNull().default(1),
    summary: text("summary").notNull(),
    stackRecommendationsJson: jsonb("stack_recommendations_json")
      .$type<StackRecommendation[]>()
      .default([]),
    folderStructureJson: jsonb("folder_structure_json")
      .$type<string[]>()
      .default([]),
    databaseSchemaSummary: text("database_schema_summary").notNull().default(""),
    apiEndpointsJson: jsonb("api_endpoints_json")
      .$type<Array<{ method: string; path: string; purpose: string }>>()
      .default([]),
    dependenciesJson: jsonb("dependencies_json").$type<string[]>().default([]),
    status: text("status").notNull().default("draft"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "project_architectures_status_check",
      sql`${t.status} IN ('draft', 'approved', 'superseded')`,
    ),
    index("project_architectures_project_idx").on(t.projectId, t.createdAt),
  ],
);

export const developmentTasks = pgTable(
  "development_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    agentRole: text("agent_role").notNull().default("project_manager"),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    priority: text("priority").notNull().default("medium"),
    status: text("status").notNull().default("pending"),
    outputSummary: text("output_summary"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "development_tasks_status_check",
      sql`${t.status} IN ('pending', 'in_progress', 'completed', 'blocked', 'failed')`,
    ),
    index("development_tasks_project_order_idx").on(t.projectId, t.sortOrder),
  ],
);

export const aiProviders = pgTable("ai_providers", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  displayName: text("display_name").notNull(),
  baseUrl: text("base_url").notNull(),
  authType: text("auth_type").notNull().default("api_key"),
  isEnabled: boolean("is_enabled").notNull().default(true),
  freeTierOnly: boolean("free_tier_only").notNull().default(true),
  priority: integer("priority").notNull().default(50),
  encryptedApiKey: text("encrypted_api_key"),
  extraConfigJson: jsonb("extra_config_json")
    .$type<Record<string, string>>()
    .default({}),
  lastHealthStatus: text("last_health_status").notNull().default("unknown"),
  lastHealthMessage: text("last_health_message"),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const aiModels = pgTable(
  "ai_models",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    providerSlug: text("provider_slug")
      .notNull()
      .references(() => aiProviders.slug, { onDelete: "cascade" }),
    modelId: text("model_id").notNull(),
    displayName: text("display_name").notNull(),
    capabilitiesJson: jsonb("capabilities_json").$type<string[]>().default([]),
    contextWindow: integer("context_window").notNull().default(32768),
    isFreeTier: boolean("is_free_tier").notNull().default(true),
    isEnabled: boolean("is_enabled").notNull().default(true),
    supportsTools: boolean("supports_tools").notNull().default(false),
    supportsStreaming: boolean("supports_streaming").notNull().default(false),
    supportsJson: boolean("supports_json").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("ai_models_provider_model_uidx").on(t.providerSlug, t.modelId),
  ],
);

export const aiExecutions = pgTable(
  "ai_executions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id").references(() => projects.id, {
      onDelete: "cascade",
    }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerSlug: text("provider_slug").notNull(),
    modelId: text("model_id").notNull(),
    taskType: text("task_type").notNull(),
    status: text("status").notNull().default("succeeded"),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    latencyMs: integer("latency_ms").notNull().default(0),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("ai_executions_user_created_idx").on(t.userId, t.createdAt),
    index("ai_executions_project_created_idx").on(t.projectId, t.createdAt),
  ],
);

export const aiAgentTasks = pgTable(
  "ai_agent_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    executionId: uuid("execution_id").references(() => aiExecutions.id, {
      onDelete: "set null",
    }),
    agentRole: text("agent_role").notNull(),
    promptSummary: text("prompt_summary").notNull(),
    responseJson: jsonb("response_json")
      .$type<Record<string, unknown>>()
      .default({}),
    filesTouchedJson: jsonb("files_touched_json").$type<string[]>().default([]),
    status: text("status").notNull().default("completed"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("ai_agent_tasks_project_created_idx").on(t.projectId, t.createdAt)],
);

export const aiUsageRecords = pgTable(
  "ai_usage_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, {
      onDelete: "set null",
    }),
    providerSlug: text("provider_slug").notNull(),
    modelId: text("model_id").notNull(),
    totalTokens: integer("total_tokens").notNull().default(0),
    requestCount: integer("request_count").notNull().default(1),
    windowDate: text("window_date").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("ai_usage_user_provider_model_day_uidx").on(
      t.userId,
      t.providerSlug,
      t.modelId,
      t.windowDate,
    ),
  ],
);

export const executionEnvironments = pgTable(
  "execution_environments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    providerKind: text("provider_kind").notNull().default("unconfigured"),
    runtime: text("runtime").notNull().default("node22"),
    status: text("status").notNull().default("idle"),
    cpuLimit: text("cpu_limit").notNull().default("1 vCPU"),
    memoryMb: integer("memory_mb").notNull().default(512),
    timeoutSeconds: integer("timeout_seconds").notNull().default(15),
    previewUrl: text("preview_url"),
    previewPort: integer("preview_port"),
    envVarsEncryptedJson: text("env_vars_encrypted_json"),
    lastHeartbeatAt: timestamp("last_heartbeat_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("execution_environments_project_uidx").on(t.projectId),
    index("execution_environments_user_idx").on(t.userId, t.updatedAt),
  ],
);

export const executionLogs = pgTable(
  "execution_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    environmentId: uuid("environment_id").references(() => executionEnvironments.id, {
      onDelete: "set null",
    }),
    executionRunId: uuid("execution_run_id").references(() => executionRuns.id, {
      onDelete: "set null",
    }),
    command: text("command").notNull(),
    stream: text("stream").notNull().default("stdout"),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("execution_logs_project_created_idx").on(t.projectId, t.createdAt)],
);

export const projectVersions = pgTable(
  "project_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    versionNumber: integer("version_number").notNull(),
    commitMessage: text("commit_message").notNull(),
    branchName: text("branch_name").notNull().default("main"),
    gitCommitSha: text("git_commit_sha"),
    authorAgent: text("author_agent").notNull().default("student"),
    filesSnapshotJson: jsonb("files_snapshot_json")
      .$type<ProjectVersionSnapshotFile[]>()
      .default([]),
    diffSummaryJson: jsonb("diff_summary_json")
      .$type<ProjectVersionDiffEntry[]>()
      .default([]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("project_versions_project_ver_uidx").on(
      t.projectId,
      t.versionNumber,
    ),
    index("project_versions_project_created_idx").on(t.projectId, t.createdAt),
  ],
);

export const projectDeployments = pgTable(
  "project_deployments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    provider: text("provider").notNull(),
    environment: text("environment").notNull().default("preview"),
    status: text("status").notNull().default("prepared"),
    deploymentUrl: text("deployment_url"),
    configSnapshotJson: jsonb("config_snapshot_json")
      .$type<Record<string, unknown>>()
      .default({}),
    logsText: text("logs_text").notNull().default(""),
    requiresPayment: boolean("requires_payment").notNull().default(false),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "project_deployments_status_check",
      sql`${t.status} IN ('prepared', 'deploying', 'deployed', 'failed', 'requires_credentials')`,
    ),
    index("project_deployments_project_created_idx").on(t.projectId, t.createdAt),
  ],
);

export const projectTests = pgTable(
  "project_tests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    executionRunId: uuid("execution_run_id").references(() => executionRuns.id, {
      onDelete: "set null",
    }),
    testType: text("test_type").notNull().default("unit"),
    suiteName: text("suite_name").notNull(),
    status: text("status").notNull().default("failed"),
    passedCount: integer("passed_count").notNull().default(0),
    failedCount: integer("failed_count").notNull().default(0),
    summary: text("summary").notNull().default(""),
    outputExcerpt: text("output_excerpt").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("project_tests_project_created_idx").on(t.projectId, t.createdAt)],
);

export const projectMemories = pgTable(
  "project_memories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    memoryKey: text("memory_key").notNull(),
    summary: text("summary").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("project_memories_project_key_uidx").on(t.projectId, t.memoryKey),
  ],
);
