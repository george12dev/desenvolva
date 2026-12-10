CREATE TABLE "skills_learned" (
	"user_id" uuid NOT NULL,
	"skill_id" text NOT NULL,
	"tier" smallint DEFAULT 1 NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "skills_learned_user_id_skill_id_pk" PRIMARY KEY("user_id","skill_id")
);
