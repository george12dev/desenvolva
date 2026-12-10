-- RLS nas tabelas de chefes e mentores, sem políticas (mesma regra da 0001).
ALTER TABLE "bosses" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "quest_progress" ENABLE ROW LEVEL SECURITY;
