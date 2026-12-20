ALTER TABLE "profiles" ADD COLUMN "graduation_year" smallint;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "skills_json" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "interests_json" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "reminders_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "preferred_study_time" text DEFAULT '19:00' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "daily_study_minutes" smallint DEFAULT 45 NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "weekly_goal_hours" smallint DEFAULT 6 NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "preferred_study_days_json" jsonb DEFAULT '["Mon","Wed","Fri","Sat"]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_daily_minutes_check" CHECK ("user_preferences"."daily_study_minutes" >= 10 AND "user_preferences"."daily_study_minutes" <= 360);--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_weekly_hours_check" CHECK ("user_preferences"."weekly_goal_hours" >= 1 AND "user_preferences"."weekly_goal_hours" <= 60);