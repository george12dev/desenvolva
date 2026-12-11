CREATE TABLE "app_keys" (
	"name" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- RLS sem políticas (mesma regra da 0001): só a API, com papel privilegiado, lê as chaves.
ALTER TABLE "app_keys" ENABLE ROW LEVEL SECURITY;