CREATE TABLE "experiments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"source" text NOT NULL,
	"experience_key" text,
	"title" text NOT NULL,
	"pillar" text,
	"level" text,
	"prediction" text,
	"protection" text,
	"status" text DEFAULT 'planejada' NOT NULL,
	"happened" text,
	"different" text,
	"takeaway" text,
	"planned_at" timestamp with time zone,
	"outcome_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "experiments_source_chk" CHECK ("experiments"."source" in ('catalogo','propria','registro-livre')),
	CONSTRAINT "experiments_status_chk" CHECK ("experiments"."status" in ('planejada','fiz','fiz-parte','nao-rolou')),
	CONSTRAINT "experiments_pillar_chk" CHECK ("experiments"."pillar" is null or "experiments"."pillar" in ('liberdade','confianca','relacao')),
	CONSTRAINT "experiments_level_chk" CHECK ("experiments"."level" is null or "experiments"."level" in ('leve','medio','ousado')),
	CONSTRAINT "experiments_title_len_chk" CHECK (char_length("experiments"."title") between 1 and 120)
);
--> statement-breakpoint
CREATE TABLE "goals" (
	"user_id" uuid NOT NULL,
	"goal_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "goals_user_id_goal_key_pk" PRIMARY KEY("user_id","goal_key")
);
--> statement-breakpoint
CREATE TABLE "milestones" (
	"user_id" uuid NOT NULL,
	"milestone_key" text NOT NULL,
	"experiment_id" uuid,
	"achieved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "milestones_user_id_milestone_key_pk" PRIMARY KEY("user_id","milestone_key")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"consent_version" integer NOT NULL,
	"consent_at" timestamp with time zone NOT NULL,
	"onboarded_at" timestamp with time zone,
	"time_zone" text DEFAULT 'America/Sao_Paulo' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usage_counts" (
	"day" date NOT NULL,
	"event" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "usage_counts_day_event_pk" PRIMARY KEY("day","event")
);
--> statement-breakpoint
ALTER TABLE "experiments" ADD CONSTRAINT "experiments_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_user_id_profiles_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_experiment_id_experiments_id_fk" FOREIGN KEY ("experiment_id") REFERENCES "public"."experiments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "experiments_user_created_idx" ON "experiments" USING btree ("user_id","created_at" DESC NULLS LAST);