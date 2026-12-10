CREATE TABLE "cards" (
	"user_id" uuid NOT NULL,
	"monster_id" text NOT NULL,
	"thought_id" text NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cards_user_id_monster_id_pk" PRIMARY KEY("user_id","monster_id")
);
--> statement-breakpoint
CREATE TABLE "thought_records" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"monster_id" text NOT NULL,
	"thought" text DEFAULT '' NOT NULL,
	"response" text NOT NULL,
	"kind" text DEFAULT 'visao' NOT NULL
);
--> statement-breakpoint
CREATE INDEX "thoughts_user_idx" ON "thought_records" USING btree ("user_id");