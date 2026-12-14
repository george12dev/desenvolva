-- Livros saíram do app (docs/specs/sem-livros.md). O XP já ganho com livros fica em xp_transactions.
DROP TABLE "user_books" CASCADE;--> statement-breakpoint
DROP TABLE "reading_logs" CASCADE;--> statement-breakpoint
DROP TABLE "reading_notes" CASCADE;--> statement-breakpoint
ALTER TABLE "profiles" DROP COLUMN "books_seeded";--> statement-breakpoint
-- conteúdo de livros do admin
DELETE FROM "content_items" WHERE "type" = 'book';--> statement-breakpoint
-- o que só existia por causa dos livros: conquista "Leitor" e item "Marcador de Página"
DELETE FROM "user_achievements" WHERE "achievement_id" = 'read3';--> statement-breakpoint
DELETE FROM "item_sockets" WHERE "item_id" = 'marcador';--> statement-breakpoint
DELETE FROM "equipment" WHERE "item_id" = 'marcador';--> statement-breakpoint
DELETE FROM "user_items" WHERE "item_id" = 'marcador';
