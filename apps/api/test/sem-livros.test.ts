/* Migração 0020_sem_livros (docs/specs/sem-livros.md): apaga livros e o que dependia deles, mas não o XP. */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, describe, expect, it } from "vitest";

const U = "44444444-4444-4444-8444-444444444444";
const before = mkdtempSync(join(tmpdir(), "mig-"));
afterAll(() => rmSync(before, { recursive: true, force: true }));

describe("migração sem livros", () => {
  it("apaga livros, conquista Leitor e Marcador, e mantém o XP", async () => {
    // banco como estava antes: todas as migrações menos a 0020
    cpSync("./drizzle", before, { recursive: true });
    const jp = join(before, "meta/_journal.json");
    const j = JSON.parse(readFileSync(jp, "utf8"));
    j.entries = j.entries.filter((e: { tag: string }) => e.tag !== "0020_sem_livros");
    writeFileSync(jp, JSON.stringify(j));
    const pg = new PGlite();
    const d = drizzle(pg);
    await migrate(d, { migrationsFolder: before });

    await pg.exec(`
      insert into profiles (id, books_seeded) values ('${U}', true);
      insert into user_books (id, user_id, title, total) values ('b', '${U}', 'Livro', 10);
      insert into reading_logs (id, user_id, book_id, from_unit, to_unit) values ('r', '${U}', 'b', 0, 10);
      insert into reading_notes (id, user_id, book_id, kind, text) values ('n', '${U}', 'b', 'nota', 'x');
      insert into xp_transactions (id, user_id, amount, type, label, src, ref, skills) values ('x', '${U}', 15, 'leitura', 'Leitura: Livro', 'book', 'b', '{}');
      insert into user_achievements (user_id, achievement_id) values ('${U}', 'read3'), ('${U}', 'first');
      insert into user_items (user_id, item_id) values ('${U}', 'marcador'), ('${U}', 'grimorio');
      insert into equipment (user_id, slot, item_id) values ('${U}', 'acessorio1', 'marcador');
      insert into content_items (type, id, data) values ('book', 'b1', '{}'), ('lesson', 'l1', '{}');
    `);

    await migrate(d, { migrationsFolder: "./drizzle" });

    const one = async (q: string) => (await pg.query<Record<string, unknown>>(q)).rows;
    expect(await one(`select to_regclass('user_books') t, to_regclass('reading_logs') l, to_regclass('reading_notes') n`)).toEqual([{ t: null, l: null, n: null }]);
    expect(await one(`select column_name from information_schema.columns where table_name = 'profiles' and column_name = 'books_seeded'`)).toEqual([]);
    expect(await one(`select amount from xp_transactions where user_id = '${U}'`)).toEqual([{ amount: 15 }]);
    expect(await one(`select achievement_id from user_achievements where user_id = '${U}'`)).toEqual([{ achievement_id: "first" }]);
    expect(await one(`select item_id from user_items where user_id = '${U}'`)).toEqual([{ item_id: "grimorio" }]);
    expect(await one(`select * from equipment where user_id = '${U}'`)).toEqual([]);
    expect(await one(`select type from content_items`)).toEqual([{ type: "lesson" }]);
  });
});
