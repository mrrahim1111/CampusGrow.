CREATE TABLE "career_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"domain_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "career_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "curricula" DROP CONSTRAINT "curricula_status_check";--> statement-breakpoint
ALTER TABLE "assessment_definitions" DROP CONSTRAINT "assessment_definitions_kind_check";--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "subcategory" text DEFAULT 'Core Engineering' NOT NULL;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "aliases_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "specializations_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "source_references_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "review_status" text DEFAULT 'published' NOT NULL;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "coverage_status" text DEFAULT 'complete' NOT NULL;--> statement-breakpoint
ALTER TABLE "career_roles" ADD COLUMN "last_reviewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "assessment_questions" ADD COLUMN "question_type" text DEFAULT 'mcq' NOT NULL;--> statement-breakpoint
ALTER TABLE "assessment_questions" ADD COLUMN "accepted_answers_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "career_categories" ADD CONSTRAINT "career_categories_domain_id_career_domains_id_fk" FOREIGN KEY ("domain_id") REFERENCES "public"."career_domains"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "career_categories_domain_idx" ON "career_categories" USING btree ("domain_id");--> statement-breakpoint
ALTER TABLE "career_roles" ADD CONSTRAINT "career_roles_category_id_career_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."career_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "career_roles_category_idx" ON "career_roles" USING btree ("category_id");--> statement-breakpoint
ALTER TABLE "career_roles" ADD CONSTRAINT "career_roles_review_status_check" CHECK ("career_roles"."review_status" IN ('draft', 'under_review', 'approved', 'published', 'archived'));--> statement-breakpoint
ALTER TABLE "career_roles" ADD CONSTRAINT "career_roles_coverage_status_check" CHECK ("career_roles"."coverage_status" IN ('complete', 'awaiting_research', 'awaiting_review'));--> statement-breakpoint
ALTER TABLE "curricula" ADD CONSTRAINT "curricula_status_check" CHECK ("curricula"."status" IN ('draft', 'under_review', 'review', 'approved', 'published', 'archived'));--> statement-breakpoint
ALTER TABLE "assessment_definitions" ADD CONSTRAINT "assessment_definitions_kind_check" CHECK ("assessment_definitions"."kind" IN ('diagnostic', 'topic', 'module', 'course', 'level', 'readiness'));--> statement-breakpoint
ALTER TABLE "assessment_questions" ADD CONSTRAINT "assessment_questions_type_check" CHECK ("assessment_questions"."question_type" IN ('mcq', 'multi_select', 'true_false', 'short_answer', 'coding'));