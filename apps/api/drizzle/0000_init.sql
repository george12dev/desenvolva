CREATE TABLE "user_books" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"catalog_id" text,
	"title" text NOT NULL,
	"author" text DEFAULT '' NOT NULL,
	"unit" text DEFAULT 'páginas' NOT NULL,
	"total" integer NOT NULL,
	"current" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "activity_completions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"activity_id" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"safety" boolean DEFAULT false NOT NULL,
	"repeat" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "content_items" (
	"type" text NOT NULL,
	"id" text NOT NULL,
	"data" jsonb NOT NULL,
	"sort" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"version" bigint DEFAULT 1 NOT NULL,
	CONSTRAINT "content_items_type_id_pk" PRIMARY KEY("type","id")
);
--> statement-breakpoint
CREATE TABLE "experiments" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"status" text DEFAULT 'planejado' NOT NULL,
	"situation" text NOT NULL,
	"prediction" text NOT NULL,
	"belief_before" smallint,
	"use_belief" boolean DEFAULT true NOT NULL,
	"safety" text[] DEFAULT '{}' NOT NULL,
	"try_behavior" text DEFAULT '' NOT NULL,
	"plan" text DEFAULT '' NOT NULL,
	"diff" smallint DEFAULT 1 NOT NULL,
	"done_at" timestamp with time zone,
	"facts" text DEFAULT '' NOT NULL,
	"interp" text DEFAULT '' NOT NULL,
	"happened" text DEFAULT '' NOT NULL,
	"belief_after" smallint,
	"learning" text DEFAULT '' NOT NULL,
	"safety_dropped" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "value_inventory" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"category" text NOT NULL,
	"text" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "journal_entries" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"kind" text NOT NULL,
	"prompt" text DEFAULT '' NOT NULL,
	"text" text NOT NULL,
	"self_esteem" smallint,
	"confidence" smallint
);
--> statement-breakpoint
CREATE TABLE "mindfulness_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"practice_id" text NOT NULL,
	"planned_secs" integer NOT NULL,
	"secs" integer NOT NULL,
	"note" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text,
	"name" text DEFAULT '' NOT NULL,
	"priorities" text[] DEFAULT '{"atencao","coragem"}' NOT NULL,
	"frequency" smallint DEFAULT 4 NOT NULL,
	"difficulty" smallint DEFAULT 2 NOT NULL,
	"xp_config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"favorites" text[] DEFAULT '{}' NOT NULL,
	"timezone" text DEFAULT 'America/Sao_Paulo' NOT NULL,
	"onboarded" boolean DEFAULT false NOT NULL,
	"tour_done" boolean DEFAULT false NOT NULL,
	"is_admin" boolean DEFAULT false NOT NULL,
	"max_level" smallint DEFAULT 1 NOT NULL,
	"reroll" jsonb DEFAULT '{"day":"","n":0}'::jsonb NOT NULL,
	"books_seeded" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quests" (
	"user_id" uuid NOT NULL,
	"activity_id" text NOT NULL,
	"status" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quests_user_id_activity_id_pk" PRIMARY KEY("user_id","activity_id")
);
--> statement-breakpoint
CREATE TABLE "reading_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"book_id" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"from_unit" integer NOT NULL,
	"to_unit" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reading_notes" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"book_id" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"kind" text NOT NULL,
	"text" text NOT NULL,
	"activity_id" text
);
--> statement-breakpoint
CREATE TABLE "content_reads" (
	"user_id" uuid NOT NULL,
	"content_id" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_reads_user_id_content_id_pk" PRIMARY KEY("user_id","content_id")
);
--> statement-breakpoint
CREATE TABLE "user_achievements" (
	"user_id" uuid NOT NULL,
	"achievement_id" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_achievements_user_id_achievement_id_pk" PRIMARY KEY("user_id","achievement_id")
);
--> statement-breakpoint
CREATE TABLE "xp_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"amount" integer NOT NULL,
	"type" text NOT NULL,
	"label" text NOT NULL,
	"src" text NOT NULL,
	"ref" text NOT NULL,
	"skills" text[] DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE INDEX "books_user_idx" ON "user_books" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "completions_user_idx" ON "activity_completions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "experiments_user_idx" ON "experiments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "inventory_user_idx" ON "value_inventory" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "journal_user_idx" ON "journal_entries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "mind_user_idx" ON "mindfulness_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "rlogs_user_idx" ON "reading_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "rnotes_user_idx" ON "reading_notes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "xp_user_idx" ON "xp_transactions" USING btree ("user_id","ts");