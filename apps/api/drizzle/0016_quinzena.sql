CREATE TABLE "checkins" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"score" smallint NOT NULL
);
--> statement-breakpoint
CREATE INDEX "checkins_user_idx" ON "checkins" USING btree ("user_id");--> statement-breakpoint
-- RLS sem políticas (mesma regra da 0001): só a API, com papel privilegiado, lê esta tabela.
ALTER TABLE "checkins" ENABLE ROW LEVEL SECURITY;
