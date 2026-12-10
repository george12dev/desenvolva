-- Liga RLS em todas as tabelas sem criar políticas.
-- A API acessa com o papel do banco (que ignora RLS) e sempre filtra por user_id.
-- Assim a chave anônima do Supabase (usada no frontend só para login) não lê nenhum dado.
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "xp_transactions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "activity_completions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "quests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "experiments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "mindfulness_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "journal_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "value_inventory" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "content_reads" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_books" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reading_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reading_notes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_achievements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "content_items" ENABLE ROW LEVEL SECURITY;
