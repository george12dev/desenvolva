-- RLS nas tabelas novas, sem políticas (mesma regra da 0001).
ALTER TABLE "push_subscriptions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "applied_requests" ENABLE ROW LEVEL SECURITY;
