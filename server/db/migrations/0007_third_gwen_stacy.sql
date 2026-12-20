CREATE TABLE "credit_accounts" (
	"user_id" text PRIMARY KEY NOT NULL,
	"balance" integer DEFAULT 4000 NOT NULL,
	"monthly_allocation" integer DEFAULT 4000 NOT NULL,
	"used_this_month" integer DEFAULT 0 NOT NULL,
	"daily_used" integer DEFAULT 0 NOT NULL,
	"daily_limit" integer DEFAULT 300 NOT NULL,
	"last_reset_date" date NOT NULL,
	"cycle_reset_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "credit_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"feature" text NOT NULL,
	"provider_slug" text,
	"model_id" text,
	"delta" integer NOT NULL,
	"balance_after" integer NOT NULL,
	"description" text NOT NULL,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "credit_transactions_feature_check" CHECK ("credit_transactions"."feature" IN ('text', 'voice', 'attachment', 'allocation'))
);
--> statement-breakpoint
CREATE TABLE "mentor_attachments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"conversation_id" uuid,
	"file_name" text NOT NULL,
	"kind" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"storage_key" text NOT NULL,
	"extracted_text" text,
	"sha256" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mentor_attachments_kind_check" CHECK ("mentor_attachments"."kind" IN ('image', 'pdf', 'document', 'code'))
);
--> statement-breakpoint
CREATE TABLE "mentor_preferences" (
	"user_id" text PRIMARY KEY NOT NULL,
	"default_provider" text,
	"default_model" text,
	"response_style" text DEFAULT 'balanced' NOT NULL,
	"personalized_learning" boolean DEFAULT true NOT NULL,
	"voice_name" text DEFAULT 'Kore' NOT NULL,
	"voice_language" text DEFAULT 'en' NOT NULL,
	"auto_detect_language" boolean DEFAULT true NOT NULL,
	"speaking_speed" text DEFAULT '1.0' NOT NULL,
	"concise_voice" boolean DEFAULT true NOT NULL,
	"auto_transcription" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mentor_conversations" DROP CONSTRAINT "mentor_conversations_mode_check";--> statement-breakpoint
ALTER TABLE "mentor_messages" DROP CONSTRAINT "mentor_messages_status_check";--> statement-breakpoint
ALTER TABLE "mentor_conversations" ADD COLUMN "selected_provider" text;--> statement-breakpoint
ALTER TABLE "mentor_conversations" ADD COLUMN "selected_model" text;--> statement-breakpoint
ALTER TABLE "mentor_conversations" ADD COLUMN "summary_text" text;--> statement-breakpoint
ALTER TABLE "mentor_messages" ADD COLUMN "provider_slug" text;--> statement-breakpoint
ALTER TABLE "mentor_messages" ADD COLUMN "attachments_json" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "mentor_messages" ADD COLUMN "feedback" text;--> statement-breakpoint
ALTER TABLE "mentor_messages" ADD COLUMN "parent_message_id" uuid;--> statement-breakpoint
ALTER TABLE "mentor_messages" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "credit_accounts" ADD CONSTRAINT "credit_accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit_transactions" ADD CONSTRAINT "credit_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mentor_attachments" ADD CONSTRAINT "mentor_attachments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mentor_attachments" ADD CONSTRAINT "mentor_attachments_conversation_id_mentor_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."mentor_conversations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mentor_preferences" ADD CONSTRAINT "mentor_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "credit_transactions_user_created_idx" ON "credit_transactions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "mentor_attachments_user_created_idx" ON "mentor_attachments" USING btree ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "mentor_conversations" ADD CONSTRAINT "mentor_conversations_mode_check" CHECK ("mentor_conversations"."mode" IN ('career_guide', 'code_helper', 'quiz_me', 'voice'));--> statement-breakpoint
ALTER TABLE "mentor_messages" ADD CONSTRAINT "mentor_messages_feedback_check" CHECK ("mentor_messages"."feedback" IS NULL OR "mentor_messages"."feedback" IN ('up', 'down'));--> statement-breakpoint
ALTER TABLE "mentor_messages" ADD CONSTRAINT "mentor_messages_status_check" CHECK ("mentor_messages"."status" IN ('completed', 'failed', 'rate_limited', 'stopped'));