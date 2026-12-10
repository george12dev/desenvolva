CREATE TABLE "bosses" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"region" text NOT NULL,
	"title" text NOT NULL,
	"steps" jsonb NOT NULL,
	"defeated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "quest_progress" (
	"user_id" uuid NOT NULL,
	"mentor_id" text NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"done_at" timestamp with time zone,
	CONSTRAINT "quest_progress_user_id_mentor_id_pk" PRIMARY KEY("user_id","mentor_id")
);
--> statement-breakpoint
CREATE INDEX "bosses_user_idx" ON "bosses" USING btree ("user_id");