-- Textos que citavam o Laboratório, que virou a aba Experimentos (docs/specs/simplificar.md).
-- Só troca se o texto ainda for o original (não sobrescreve edições do admin).
UPDATE "content_items" SET "data" = jsonb_set("data", '{desc}', to_jsonb('Escolher uma situação e montar um experimento pequeno na aba Experimentos.'::text)), "updated_at" = now(), "version" = "version" + 1
WHERE "type" = 'activity' AND "id" = 'c1' AND "data"->>'desc' = 'Escolher uma situação e montar um experimento pequeno no Laboratório.';--> statement-breakpoint
UPDATE "content_items" SET "data" = jsonb_set("data", '{steps,0}', to_jsonb('Abra a aba Experimentos e toque em Novo experimento.'::text)), "updated_at" = now(), "version" = "version" + 1
WHERE "type" = 'activity' AND "id" = 'c1' AND "data"->'steps'->>0 = 'Abra o Laboratório e toque em Novo experimento.';--> statement-breakpoint
UPDATE "content_items" SET "data" = jsonb_set("data", '{tryIt}', to_jsonb('Crie um experimento na aba Experimentos, mesmo que só planeje por enquanto.'::text)), "updated_at" = now(), "version" = "version" + 1
WHERE "type" = 'lesson' AND "id" = 'l8' AND "data"->>'tryIt' = 'Crie um experimento no Laboratório, mesmo que só planeje por enquanto.';--> statement-breakpoint
UPDATE "content_items" SET "data" = jsonb_set("data", '{action}', to_jsonb('Faça um experimento na aba Experimentos e compare o que você imaginou com o que aconteceu.'::text)), "updated_at" = now(), "version" = "version" + 1
WHERE "type" = 'stoic' AND "id" = 's7' AND "data"->>'action' = 'Faça um experimento no Laboratório e compare previsão e realidade.';--> statement-breakpoint
UPDATE "content_items" SET "data" = jsonb_set("data", '{steps,3}', to_jsonb('Compare sem julgar. Pode usar a aba Experimentos para isso.'::text)), "updated_at" = now(), "version" = "version" + 1
WHERE "type" = 'activity' AND "id" = 'c2' AND "data"->'steps'->>3 = 'Compare sem julgar. Pode usar o Laboratório para isso.';--> statement-breakpoint
UPDATE "content_items" SET "data" = jsonb_set("data", '{steps,3}', to_jsonb('Se preferir, monte como experimento na aba Experimentos.'::text)), "updated_at" = now(), "version" = "version" + 1
WHERE "type" = 'activity' AND "id" = 'c3' AND "data"->'steps'->>3 = 'Se preferir, monte como experimento no Laboratório.';
