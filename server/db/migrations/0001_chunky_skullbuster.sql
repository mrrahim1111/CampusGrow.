CREATE TABLE "career_domains" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "career_domains_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "course_skills" (
	"course_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	"target_level" text DEFAULT 'beginner' NOT NULL,
	CONSTRAINT "course_skills_course_id_skill_id_pk" PRIMARY KEY("course_id","skill_id"),
	CONSTRAINT "course_skills_level_check" CHECK ("course_skills"."target_level" IN ('beginner', 'intermediate', 'advanced', 'professional'))
);
--> statement-breakpoint
CREATE TABLE "curricula" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_id" uuid NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"title" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"estimated_hours" integer DEFAULT 80 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "curricula_status_check" CHECK ("curricula"."status" IN ('draft', 'review', 'published', 'archived'))
);
--> statement-breakpoint
CREATE TABLE "curriculum_courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"level_id" uuid NOT NULL,
	"course_id" uuid NOT NULL,
	"position" integer DEFAULT 1 NOT NULL,
	"is_required" boolean DEFAULT true NOT NULL,
	"rationale" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "curriculum_generation_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_id" uuid NOT NULL,
	"actor_user_id" text NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"model_name" text NOT NULL,
	"draft_json" jsonb,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "curriculum_gen_jobs_status_check" CHECK ("curriculum_generation_jobs"."status" IN ('queued', 'running', 'draft_ready', 'approved', 'rejected', 'failed'))
);
--> statement-breakpoint
CREATE TABLE "curriculum_levels" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"curriculum_id" uuid NOT NULL,
	"level_number" smallint NOT NULL,
	"title" text NOT NULL,
	"purpose" text NOT NULL,
	CONSTRAINT "curriculum_levels_num_check" CHECK ("curriculum_levels"."level_number" >= 1 AND "curriculum_levels"."level_number" <= 5)
);
--> statement-breakpoint
CREATE TABLE "skill_progress" (
	"user_id" text NOT NULL,
	"skill_id" uuid NOT NULL,
	"proficiency" text DEFAULT 'not_started' NOT NULL,
	"evidence_score" smallint DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "skill_progress_user_id_skill_id_pk" PRIMARY KEY("user_id","skill_id"),
	CONSTRAINT "skill_progress_proficiency_check" CHECK ("skill_progress"."proficiency" IN ('not_started', 'beginner', 'intermediate', 'advanced', 'professional'))
);
--> statement-breakpoint
CREATE TABLE "bookmarks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"title" text NOT NULL,
	"href" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookmarks_target_type_check" CHECK ("bookmarks"."target_type" IN ('role', 'course', 'lesson'))
);
--> statement-breakpoint
CREATE TABLE "learning_activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"activity_type" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"title" text NOT NULL,
	"href" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lesson_resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lesson_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"url" text,
	"notes" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lesson_resources_kind_check" CHECK ("lesson_resources"."kind" IN ('video', 'pdf', 'article', 'docs', 'flashcard', 'exercise'))
);
--> statement-breakpoint
CREATE TABLE "sub_courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"module_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"template_id" uuid NOT NULL,
	"submission_url" text,
	"notes" text NOT NULL,
	"status" text DEFAULT 'submitted' NOT NULL,
	"score" smallint,
	"feedback" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_submissions_status_check" CHECK ("project_submissions"."status" IN ('submitted', 'evaluated'))
);
--> statement-breakpoint
CREATE TABLE "project_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"difficulty" text DEFAULT 'beginner' NOT NULL,
	"problem_statement" text NOT NULL,
	"description" text NOT NULL,
	"outcomes_json" jsonb DEFAULT '[]'::jsonb,
	"technologies_json" jsonb DEFAULT '[]'::jsonb,
	"milestones_json" jsonb DEFAULT '[]'::jsonb,
	"evaluation_criteria_json" jsonb DEFAULT '[]'::jsonb,
	"course_id" uuid,
	"role_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_templates_slug_unique" UNIQUE("slug"),
	CONSTRAINT "project_templates_difficulty_check" CHECK ("project_templates"."difficulty" IN ('beginner', 'intermediate', 'advanced', 'professional'))
);
--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "domain_id" uuid;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "overview" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "difficulty" text DEFAULT 'intermediate' NOT NULL;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "estimated_weeks" integer DEFAULT 16 NOT NULL;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "languages_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "frameworks_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "tools_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "soft_skills_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "math_requirements_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "cs_prerequisites_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "industry_applications_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "career_progression_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "related_role_slugs_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "skills" ADD COLUMN "description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "skills" ADD COLUMN "difficulty" text DEFAULT 'beginner' NOT NULL;--> statement-breakpoint
ALTER TABLE "skills" ADD COLUMN "technologies_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "skills" ADD COLUMN "prerequisites_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "skills" ADD COLUMN "assessment_criteria" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "objectives_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "skills_covered_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "technologies_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "prerequisites_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "status" text DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "topic_id" uuid;--> statement-breakpoint
ALTER TABLE "modules" ADD COLUMN "sub_course_id" uuid;--> statement-breakpoint
ALTER TABLE "course_skills" ADD CONSTRAINT "course_skills_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_skills" ADD CONSTRAINT "course_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curricula" ADD CONSTRAINT "curricula_role_id_career_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_courses" ADD CONSTRAINT "curriculum_courses_level_id_curriculum_levels_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."curriculum_levels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_courses" ADD CONSTRAINT "curriculum_courses_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_generation_jobs" ADD CONSTRAINT "curriculum_generation_jobs_role_id_career_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."career_roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_generation_jobs" ADD CONSTRAINT "curriculum_generation_jobs_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curriculum_levels" ADD CONSTRAINT "curriculum_levels_curriculum_id_curricula_id_fk" FOREIGN KEY ("curriculum_id") REFERENCES "public"."curricula"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_progress" ADD CONSTRAINT "skill_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "skill_progress" ADD CONSTRAINT "skill_progress_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_activity" ADD CONSTRAINT "learning_activity_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lesson_resources" ADD CONSTRAINT "lesson_resources_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sub_courses" ADD CONSTRAINT "sub_courses_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "topics" ADD CONSTRAINT "topics_module_id_modules_id_fk" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_submissions" ADD CONSTRAINT "project_submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_submissions" ADD CONSTRAINT "project_submissions_template_id_project_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."project_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_templates" ADD CONSTRAINT "project_templates_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_templates" ADD CONSTRAINT "project_templates_role_id_career_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."career_roles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "curricula_role_ver_uidx" ON "curricula" USING btree ("role_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "curriculum_courses_level_course_uidx" ON "curriculum_courses" USING btree ("level_id","course_id");--> statement-breakpoint
CREATE INDEX "curriculum_courses_level_pos_idx" ON "curriculum_courses" USING btree ("level_id","position");--> statement-breakpoint
CREATE INDEX "curriculum_gen_jobs_role_idx" ON "curriculum_generation_jobs" USING btree ("role_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "curriculum_levels_num_uidx" ON "curriculum_levels" USING btree ("curriculum_id","level_number");--> statement-breakpoint
CREATE UNIQUE INDEX "bookmarks_user_target_uidx" ON "bookmarks" USING btree ("user_id","target_type","target_id");--> statement-breakpoint
CREATE INDEX "learning_activity_user_created_idx" ON "learning_activity" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "lesson_resources_lesson_idx" ON "lesson_resources" USING btree ("lesson_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "sub_courses_course_slug_uidx" ON "sub_courses" USING btree ("course_id","slug");--> statement-breakpoint
CREATE INDEX "sub_courses_course_sort_idx" ON "sub_courses" USING btree ("course_id","sort_order");--> statement-breakpoint
CREATE UNIQUE INDEX "topics_module_slug_uidx" ON "topics" USING btree ("module_id","slug");--> statement-breakpoint
CREATE INDEX "topics_module_sort_idx" ON "topics" USING btree ("module_id","sort_order");--> statement-breakpoint
CREATE INDEX "project_submissions_user_idx" ON "project_submissions" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "career_roles" ADD CONSTRAINT "career_roles_domain_id_career_domains_id_fk" FOREIGN KEY ("domain_id") REFERENCES "public"."career_domains"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "lessons" ADD CONSTRAINT "lessons_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "modules" ADD CONSTRAINT "modules_sub_course_id_sub_courses_id_fk" FOREIGN KEY ("sub_course_id") REFERENCES "public"."sub_courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "career_roles_domain_idx" ON "career_roles" USING btree ("domain_id");--> statement-breakpoint
ALTER TABLE "career_roles" ADD CONSTRAINT "career_roles_difficulty_check" CHECK ("career_roles"."difficulty" IN ('beginner', 'intermediate', 'advanced'));--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_status_check" CHECK ("courses"."status" IN ('draft', 'review', 'published', 'archived'));