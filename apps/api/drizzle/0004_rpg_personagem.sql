CREATE TABLE "characters" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"class_id" text DEFAULT 'aprendiz' NOT NULL,
	"class_xp_base" integer DEFAULT 0 NOT NULL,
	"class_at" timestamp with time zone DEFAULT now() NOT NULL,
	"first_class_id" text,
	"first_class_level" smallint,
	"repick_used" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "rpg_hidden" boolean DEFAULT false NOT NULL;