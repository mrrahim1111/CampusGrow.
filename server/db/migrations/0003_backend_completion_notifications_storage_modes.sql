CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"kind" text DEFAULT 'system' NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"href" text,
	"is_read" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notifications_kind_check" CHECK ("notifications"."kind" IN ('milestone', 'roadmap', 'project', 'assessment', 'system'))
);
--> statement-breakpoint
ALTER TABLE "learning_activity" ADD COLUMN "duration_minutes" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "mentor_conversations" ADD COLUMN "mode" text DEFAULT 'career_guide' NOT NULL;--> statement-breakpoint
ALTER TABLE "generation_jobs" ADD COLUMN "prompt" text;--> statement-breakpoint
ALTER TABLE "generation_jobs" ADD COLUMN "model_id" text;--> statement-breakpoint
ALTER TABLE "generation_jobs" ADD COLUMN "summary" text;--> statement-breakpoint
ALTER TABLE "project_files" ADD COLUMN "mime_type" text DEFAULT 'text/plain' NOT NULL;--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "version" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "notifications_user_read_idx" ON "notifications" USING btree ("user_id","is_read","created_at");--> statement-breakpoint
ALTER TABLE "learning_activity" ADD CONSTRAINT "learning_activity_duration_check" CHECK ("learning_activity"."duration_minutes" >= 0 AND "learning_activity"."duration_minutes" <= 480);--> statement-breakpoint
ALTER TABLE "mentor_conversations" ADD CONSTRAINT "mentor_conversations_mode_check" CHECK ("mentor_conversations"."mode" IN ('career_guide', 'code_helper', 'quiz_me'));--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_version_check" CHECK ("projects"."version" >= 1);