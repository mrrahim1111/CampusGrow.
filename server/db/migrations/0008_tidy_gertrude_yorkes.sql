CREATE TABLE "challenge_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"challenge_id" uuid NOT NULL,
	"runtime" text NOT NULL,
	"code" text NOT NULL,
	"status" text NOT NULL,
	"passed_cases" smallint DEFAULT 0 NOT NULL,
	"total_cases" smallint DEFAULT 0 NOT NULL,
	"results_json" jsonb DEFAULT '[]'::jsonb,
	"duration_ms" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "challenge_submissions_status_check" CHECK ("challenge_submissions"."status" IN ('passed', 'failed', 'error', 'timed_out'))
);
--> statement-breakpoint
CREATE TABLE "challenge_test_cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"challenge_id" uuid NOT NULL,
	"input_payload" text DEFAULT '' NOT NULL,
	"expected_stdout" text NOT NULL,
	"description" text DEFAULT 'Standard case' NOT NULL,
	"is_hidden" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coding_challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'dsa' NOT NULL,
	"dsa_topic_slug" text DEFAULT 'arrays' NOT NULL,
	"difficulty" text DEFAULT 'easy' NOT NULL,
	"problem_statement" text NOT NULL,
	"input_format" text NOT NULL,
	"output_format" text NOT NULL,
	"constraints_text" text NOT NULL,
	"examples_json" jsonb DEFAULT '[]'::jsonb,
	"starter_code_json" jsonb DEFAULT '{}'::jsonb,
	"solution_code_json" jsonb DEFAULT '{}'::jsonb,
	"complexity_analysis" text DEFAULT '' NOT NULL,
	"hints_json" jsonb DEFAULT '[]'::jsonb,
	"tags_json" jsonb DEFAULT '[]'::jsonb,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "coding_challenges_slug_unique" UNIQUE("slug"),
	CONSTRAINT "coding_challenges_cat_check" CHECK ("coding_challenges"."category" IN ('dsa', 'language', 'interview', 'debugging')),
	CONSTRAINT "coding_challenges_diff_check" CHECK ("coding_challenges"."difficulty" IN ('easy', 'medium', 'hard'))
);
--> statement-breakpoint
CREATE TABLE "content_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"stage" text NOT NULL,
	"target_slug" text NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"model_id" text NOT NULL,
	"payload_json" jsonb NOT NULL,
	"validation_report_json" jsonb DEFAULT '{"valid":false,"warnings":[],"errors":[]}'::jsonb,
	"version_number" integer DEFAULT 1 NOT NULL,
	"actor_user_id" text,
	"approved_by_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "content_drafts_stage_check" CHECK ("content_drafts"."stage" IN ('curriculum_plan', 'course', 'module', 'lesson', 'tutorial', 'reference', 'challenge', 'interview')),
	CONSTRAINT "content_drafts_status_check" CHECK ("content_drafts"."status" IN ('draft', 'validated', 'approved', 'published', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE "exercise_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"exercise_id" uuid NOT NULL,
	"submitted_answer" text NOT NULL,
	"is_correct" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "interactive_exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lesson_id" uuid,
	"tutorial_slug" text DEFAULT 'general' NOT NULL,
	"exercise_type" text DEFAULT 'output_prediction' NOT NULL,
	"difficulty" text DEFAULT 'easy' NOT NULL,
	"prompt" text NOT NULL,
	"code_snippet" text DEFAULT '' NOT NULL,
	"options_json" jsonb DEFAULT '[]'::jsonb,
	"correct_answer" text NOT NULL,
	"hint" text DEFAULT '' NOT NULL,
	"explanation" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	CONSTRAINT "interactive_exercises_type_check" CHECK ("interactive_exercises"."exercise_type" IN ('output_prediction', 'fill_blank', 'debug_fix', 'mcq'))
);
--> statement-breakpoint
CREATE TABLE "interview_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"domain_slug" text NOT NULL,
	"domain_name" text NOT NULL,
	"difficulty" text DEFAULT 'medium' NOT NULL,
	"question" text NOT NULL,
	"answer_summary" text NOT NULL,
	"key_points_json" jsonb DEFAULT '[]'::jsonb,
	"code_example" text,
	"follow_ups_json" jsonb DEFAULT '[]'::jsonb,
	"tags_json" jsonb DEFAULT '[]'::jsonb,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "programming_references" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"technology_slug" text NOT NULL,
	"technology_name" text NOT NULL,
	"category" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"syntax_signature" text NOT NULL,
	"description" text NOT NULL,
	"example_code" text NOT NULL,
	"runnable_runtime" text DEFAULT 'none' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "programming_references_slug_unique" UNIQUE("slug"),
	CONSTRAINT "programming_refs_runtime_check" CHECK ("programming_references"."runnable_runtime" IN ('node22', 'python312', 'html_preview', 'none'))
);
--> statement-breakpoint
CREATE TABLE "tutorial_tracks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'language' NOT NULL,
	"summary" text NOT NULL,
	"prerequisites_json" jsonb DEFAULT '[]'::jsonb,
	"toc_json" jsonb DEFAULT '[]'::jsonb,
	"runnable_runtime" text DEFAULT 'reference_only' NOT NULL,
	"course_id" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tutorial_tracks_slug_unique" UNIQUE("slug"),
	CONSTRAINT "tutorial_tracks_runtime_check" CHECK ("tutorial_tracks"."runnable_runtime" IN ('node22', 'python312', 'html_preview', 'reference_only'))
);
--> statement-breakpoint
ALTER TABLE "challenge_submissions" ADD CONSTRAINT "challenge_submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge_submissions" ADD CONSTRAINT "challenge_submissions_challenge_id_coding_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."coding_challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "challenge_test_cases" ADD CONSTRAINT "challenge_test_cases_challenge_id_coding_challenges_id_fk" FOREIGN KEY ("challenge_id") REFERENCES "public"."coding_challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_drafts" ADD CONSTRAINT "content_drafts_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_drafts" ADD CONSTRAINT "content_drafts_approved_by_user_id_users_id_fk" FOREIGN KEY ("approved_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_submissions" ADD CONSTRAINT "exercise_submissions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercise_submissions" ADD CONSTRAINT "exercise_submissions_exercise_id_interactive_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."interactive_exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interactive_exercises" ADD CONSTRAINT "interactive_exercises_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tutorial_tracks" ADD CONSTRAINT "tutorial_tracks_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "challenge_submissions_user_idx" ON "challenge_submissions" USING btree ("user_id","challenge_id","created_at");--> statement-breakpoint
CREATE INDEX "challenge_test_cases_chal_idx" ON "challenge_test_cases" USING btree ("challenge_id","sort_order");--> statement-breakpoint
CREATE INDEX "coding_challenges_topic_diff_idx" ON "coding_challenges" USING btree ("dsa_topic_slug","difficulty");--> statement-breakpoint
CREATE INDEX "content_drafts_stage_status_idx" ON "content_drafts" USING btree ("stage","status");--> statement-breakpoint
CREATE INDEX "exercise_submissions_user_idx" ON "exercise_submissions" USING btree ("user_id","exercise_id");--> statement-breakpoint
CREATE INDEX "interactive_exercises_tut_idx" ON "interactive_exercises" USING btree ("tutorial_slug","sort_order");--> statement-breakpoint
CREATE INDEX "interview_questions_domain_idx" ON "interview_questions" USING btree ("domain_slug","difficulty");--> statement-breakpoint
CREATE INDEX "programming_refs_tech_cat_idx" ON "programming_references" USING btree ("technology_slug","category");--> statement-breakpoint
CREATE INDEX "tutorial_tracks_cat_sort_idx" ON "tutorial_tracks" USING btree ("category","sort_order");