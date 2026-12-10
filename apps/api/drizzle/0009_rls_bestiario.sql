-- RLS nas tabelas do bestiário, sem políticas (mesma regra da 0001).
ALTER TABLE "thought_records" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "cards" ENABLE ROW LEVEL SECURITY;
