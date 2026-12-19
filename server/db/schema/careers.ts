import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { onboardingResponses, users } from "./identity";
import { courses } from "./learning";

export const careerDomains = pgTable("career_domains", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const careerCategories = pgTable(
  "career_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    domainId: uuid("domain_id")
      .notNull()
      .references(() => careerDomains.id, { onDelete: "cascade" }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("career_categories_domain_idx").on(t.domainId)],
);

export const careerRoles = pgTable(
  "career_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    domainId: uuid("domain_id").references(() => careerDomains.id, {
      onDelete: "set null",
    }),
    categoryId: uuid("category_id").references(() => careerCategories.id, {
      onDelete: "set null",
    }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    family: text("family").notNull(),
    subcategory: text("subcategory").notNull().default("Core Engineering"),
    aliasesJson: jsonb("aliases_json").$type<string[]>().default([]),
    specializationsJson: jsonb("specializations_json")
      .$type<string[]>()
      .default([]),
    summary: text("summary").notNull(),
    dayToDay: text("day_to_day").notNull(),
    overview: text("overview").notNull().default(""),
    difficulty: text("difficulty").notNull().default("intermediate"),
    estimatedWeeks: integer("estimated_weeks").notNull().default(16),
    languagesJson: jsonb("languages_json").$type<string[]>().default([]),
    frameworksJson: jsonb("frameworks_json").$type<string[]>().default([]),
    toolsJson: jsonb("tools_json").$type<string[]>().default([]),
    softSkillsJson: jsonb("soft_skills_json").$type<string[]>().default([]),
    mathRequirementsJson: jsonb("math_requirements_json")
      .$type<string[]>()
      .default([]),
    csPrerequisitesJson: jsonb("cs_prerequisites_json")
      .$type<string[]>()
      .default([]),
    industryApplicationsJson: jsonb("industry_applications_json")
      .$type<string[]>()
      .default([]),
    careerProgressionJson: jsonb("career_progression_json")
      .$type<string[]>()
      .default([]),
    relatedRoleSlugsJson: jsonb("related_role_slugs_json")
      .$type<string[]>()
      .default([]),
    sourceReferencesJson: jsonb("source_references_json")
      .$type<string[]>()
      .default([]),
    reviewStatus: text("review_status").notNull().default("published"),
    coverageStatus: text("coverage_status").notNull().default("complete"),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "career_roles_difficulty_check",
      sql`${t.difficulty} IN ('beginner', 'intermediate', 'advanced')`,
    ),
    check(
      "career_roles_review_status_check",
      sql`${t.reviewStatus} IN ('draft', 'under_review', 'approved', 'published', 'archived')`,
    ),
    check(
      "career_roles_coverage_status_check",
      sql`${t.coverageStatus} IN ('complete', 'awaiting_research', 'awaiting_review')`,
    ),
    index("career_roles_domain_idx").on(t.domainId),
    index("career_roles_category_idx").on(t.categoryId),
  ],
);

export const skills = pgTable("skills", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  difficulty: text("difficulty").notNull().default("beginner"),
  technologiesJson: jsonb("technologies_json").$type<string[]>().default([]),
  prerequisitesJson: jsonb("prerequisites_json").$type<string[]>().default([]),
  assessmentCriteria: text("assessment_criteria").notNull().default(""),
});

export const roleSkills = pgTable(
  "role_skills",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => careerRoles.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    importance: text("importance").notNull().default("core"),
  },
  (t) => [
    primaryKey({ columns: [t.roleId, t.skillId] }),
    check(
      "role_skills_importance_check",
      sql`${t.importance} IN ('core', 'supporting')`,
    ),
  ],
);

export const courseSkills = pgTable(
  "course_skills",
  {
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    targetLevel: text("target_level").notNull().default("beginner"),
  },
  (t) => [
    primaryKey({ columns: [t.courseId, t.skillId] }),
    check(
      "course_skills_level_check",
      sql`${t.targetLevel} IN ('beginner', 'intermediate', 'advanced', 'professional')`,
    ),
  ],
);

export const skillProgress = pgTable(
  "skill_progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
    proficiency: text("proficiency").notNull().default("not_started"),
    evidenceScore: smallint("evidence_score").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.skillId] }),
    check(
      "skill_progress_proficiency_check",
      sql`${t.proficiency} IN ('not_started', 'beginner', 'intermediate', 'advanced', 'professional')`,
    ),
  ],
);

export const curricula = pgTable(
  "curricula",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => careerRoles.id, { onDelete: "cascade" }),
    version: integer("version").notNull().default(1),
    status: text("status").notNull().default("published"),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    estimatedHours: integer("estimated_hours").notNull().default(80),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "curricula_status_check",
      sql`${t.status} IN ('draft', 'under_review', 'review', 'approved', 'published', 'archived')`,
    ),
    uniqueIndex("curricula_role_ver_uidx").on(t.roleId, t.version),
  ],
);

export const curriculumLevels = pgTable(
  "curriculum_levels",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    curriculumId: uuid("curriculum_id")
      .notNull()
      .references(() => curricula.id, { onDelete: "cascade" }),
    levelNumber: smallint("level_number").notNull(),
    title: text("title").notNull(),
    purpose: text("purpose").notNull(),
  },
  (t) => [
    check(
      "curriculum_levels_num_check",
      sql`${t.levelNumber} >= 1 AND ${t.levelNumber} <= 5`,
    ),
    uniqueIndex("curriculum_levels_num_uidx").on(t.curriculumId, t.levelNumber),
  ],
);

export const curriculumCourses = pgTable(
  "curriculum_courses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    levelId: uuid("level_id")
      .notNull()
      .references(() => curriculumLevels.id, { onDelete: "cascade" }),
    courseId: uuid("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "restrict" }),
    position: integer("position").notNull().default(1),
    isRequired: boolean("is_required").notNull().default(true),
    rationale: text("rationale").notNull().default(""),
  },
  (t) => [
    uniqueIndex("curriculum_courses_level_course_uidx").on(
      t.levelId,
      t.courseId,
    ),
    index("curriculum_courses_level_pos_idx").on(t.levelId, t.position),
  ],
);

export const curriculumGenerationJobs = pgTable(
  "curriculum_generation_jobs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => careerRoles.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("queued"),
    modelName: text("model_name").notNull(),
    draftJson: jsonb("draft_json").$type<Record<string, unknown>>(),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "curriculum_gen_jobs_status_check",
      sql`${t.status} IN ('queued', 'running', 'draft_ready', 'approved', 'rejected', 'failed')`,
    ),
    index("curriculum_gen_jobs_role_idx").on(t.roleId, t.createdAt),
  ],
);

export interface RoleSuggestionItem {
  roleSlug: string;
  roleTitle: string;
  score: number;
  reasons: string[];
}

export const roleDiscoveryResults = pgTable(
  "role_discovery_results",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    onboardingResponseId: uuid("onboarding_response_id").references(
      () => onboardingResponses.id,
      { onDelete: "set null" },
    ),
    suggestionsJson: jsonb("suggestions_json")
      .$type<RoleSuggestionItem[]>()
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("role_discovery_results_user_id_idx").on(t.userId)],
);

export const userRoleSelections = pgTable(
  "user_role_selections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => careerRoles.id, { onDelete: "restrict" }),
    selectionSource: text("selection_source").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    selectedAt: timestamp("selected_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deactivatedAt: timestamp("deactivated_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "user_role_selections_source_check",
      sql`${t.selectionSource} IN ('direct', 'discovery')`,
    ),
    index("user_role_selections_user_id_idx").on(t.userId),
    uniqueIndex("user_role_selections_active_uidx")
      .on(t.userId)
      .where(sql`${t.isActive} = true`),
  ],
);

export const learningRoadmaps = pgTable(
  "learning_roadmaps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => careerRoles.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "learning_roadmaps_status_check",
      sql`${t.status} IN ('active', 'archived')`,
    ),
    index("learning_roadmaps_user_updated_idx").on(t.userId, t.updatedAt),
  ],
);

export const roadmapItems = pgTable(
  "roadmap_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roadmapId: uuid("roadmap_id")
      .notNull()
      .references(() => learningRoadmaps.id, { onDelete: "cascade" }),
    itemType: text("item_type").notNull(),
    targetId: uuid("target_id").notNull(),
    stage: text("stage").notNull(),
    position: integer("position").notNull(),
    rationale: text("rationale").notNull(),
    isRequired: boolean("is_required").notNull().default(true),
  },
  (t) => [
    check(
      "roadmap_items_type_check",
      sql`${t.itemType} IN ('course', 'lesson', 'assessment', 'project_template')`,
    ),
    check(
      "roadmap_items_stage_check",
      sql`${t.stage} IN ('foundation', 'core', 'role_specific', 'checkpoint')`,
    ),
    index("roadmap_items_roadmap_pos_idx").on(t.roadmapId, t.position),
  ],
);
