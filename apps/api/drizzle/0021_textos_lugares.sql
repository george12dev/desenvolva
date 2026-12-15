-- Textos que apontavam para lugares que não existem mais ("aba Desafios", "Treinar").
-- Só troca se o texto ainda for o original (não sobrescreve edições do admin).
UPDATE "content_items" SET "data" = jsonb_set("data", '{tryIt}', to_jsonb('Em Praticar, use “Sua escada de desafios” e escolha um desafio leve.'::text)), "updated_at" = now(), "version" = "version" + 1
WHERE "type" = 'lesson' AND "id" = 'l13' AND "data"->>'tryIt' = 'Escolha um desafio leve na aba Desafios.';--> statement-breakpoint
UPDATE "content_items" SET "data" = jsonb_set("data", '{steps,0}', to_jsonb('Abra Praticar e toque em Autoestima.'::text)), "updated_at" = now(), "version" = "version" + 1
WHERE "type" = 'activity' AND "id" = 'd1' AND "data"->'steps'->>0 = 'Abra Treinar, aba Autoestima.';
