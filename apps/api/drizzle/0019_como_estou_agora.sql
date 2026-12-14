CREATE TABLE "moods" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"ts" timestamp with time zone DEFAULT now() NOT NULL,
	"anxiety" smallint NOT NULL,
	"mood" smallint
);
--> statement-breakpoint
CREATE INDEX "moods_user_idx" ON "moods" USING btree ("user_id");--> statement-breakpoint
-- RLS sem políticas (mesma regra da 0001): só a API, com papel privilegiado, lê esta tabela.
ALTER TABLE "moods" ENABLE ROW LEVEL SECURITY;
