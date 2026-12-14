ALTER TABLE "quest_progress" ADD COLUMN "active_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "quest_progress" ADD COLUMN "paused_at" timestamp with time zone;