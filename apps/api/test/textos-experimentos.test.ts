/* Migração 0025 (docs/specs/simplificar.md): textos que citavam o Laboratório passam a citar a aba Experimentos,
   só onde o texto ainda é o original. */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";

describe("migração 0025: textos da aba Experimentos", () => {
  it("troca o texto original e não mexe em texto editado", async () => {
    const pg = new PGlite();
    await pg.exec(`CREATE TABLE content_items (type text, id text, data jsonb, updated_at timestamptz, version int default 1);
      INSERT INTO content_items VALUES
        ('activity','c1','{"desc":"Escolher uma situação e montar um experimento pequeno no Laboratório.","steps":["Abra o Laboratório e toque em Novo experimento."]}', now(), 1),
        ('lesson','l8','{"tryIt":"Texto editado pelo admin."}', now(), 1);`);
    const sql = readFileSync(new URL("../drizzle/0025_textos_experimentos.sql", import.meta.url), "utf8");
    for (const s of sql.split("--> statement-breakpoint")) await pg.exec(s);
    const c1 = (await pg.query<{ data: { desc: string; steps: string[] } }>("select data from content_items where id='c1'")).rows[0]!.data;
    expect(c1.desc).toContain("aba Experimentos");
    expect(c1.steps[0]).toBe("Abra a aba Experimentos e toque em Novo experimento.");
    const l8 = (await pg.query<{ data: { tryIt: string } }>("select data from content_items where id='l8'")).rows[0]!.data;
    expect(l8.tryIt).toBe("Texto editado pelo admin.");
  });
});
