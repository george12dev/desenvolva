-- RLS nas tabelas de equipamento, sem políticas (mesma regra da 0001).
ALTER TABLE "user_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "equipment" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "item_sockets" ENABLE ROW LEVEL SECURITY;
