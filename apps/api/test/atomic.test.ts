/* Ações atômicas: uma falha no meio de uma ação não deixa nada gravado pela metade,
   reenvios com a mesma chave não duplicam (nem ao mesmo tempo) e a exclusão de conta é tudo ou nada. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { seedItems } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { deleteUserData, invalidateContent } from "../src/services/game";

const U1 = "33333333-3333-4333-8333-333333333333";
let pg: PGlite;
let db: Db;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  pg = new PGlite();
  const d = drizzle(pg, { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
  app = createApp({
    db: () => ({ db }),
    verify: async t => (t === "t1" ? { id: U1, email: "a@x.com" } : null),
    env: () => ({ WEB_ORIGIN: "http://localhost:3000" })
  });
});

const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
  const r = await app.request(path, { method, headers: { Authorization: "Bearer t1", "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: (await r.json()) as any };
};
const count = async (t: typeof schema.xpTransactions | typeof schema.completions) =>
  (await db.select().from(t).where(eq(t.userId, U1))).length;

/** Faz o banco recusar gravações numa tabela (simula uma falha no meio de uma ação). */
async function breakTable(table: string, op: "INSERT" | "DELETE") {
  await pg.exec(`
    create or replace function test_fail() returns trigger language plpgsql as $$ begin raise exception 'falha simulada'; end $$;
    create trigger test_fail before ${op} on ${table} for each row execute function test_fail();`);
}
const fixTable = (table: string) => pg.exec(`drop trigger if exists test_fail on ${table};`);

describe("ações atômicas", () => {
  it("falha no meio da ação desfaz o XP já concedido", async () => {
    await call("GET", "/v1/state"); // cria o perfil
    await breakTable("user_achievements", "INSERT");
    try {
      const r = await call("POST", "/v1/activities/a1/complete", { note: "aprendi" }, { "Idempotency-Key": "k-falha" });
      expect(r.status).toBe(500);
    } finally { await fixTable("user_achievements"); }
    expect(await count(schema.xpTransactions)).toBe(0);
    expect(await count(schema.completions)).toBe(0);
    // a chave também foi desfeita: reenviar a mesma ação funciona
    const again = await call("POST", "/v1/activities/a1/complete", { note: "aprendi" }, { "Idempotency-Key": "k-falha" });
    expect(again.status).toBe(200);
    expect(again.json.duplicate).toBeUndefined();
    expect(await count(schema.completions)).toBe(1);
  });

  it("dois envios simultâneos com a mesma chave contam uma vez só", async () => {
    const before = await count(schema.completions);
    const h = { "Idempotency-Key": "k-dupla" };
    const [a, b] = await Promise.all([
      call("POST", "/v1/activities/a2/complete", {}, h),
      call("POST", "/v1/activities/a2/complete", {}, h)
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect([a.json.duplicate, b.json.duplicate].filter(Boolean)).toHaveLength(1);
    expect(await count(schema.completions)).toBe(before + 1);
  });

  it("resposta de erro não deixa gravações", async () => {
    const before = await count(schema.completions);
    const r = await call("POST", "/v1/activities/nao-existe/complete", {});
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(await count(schema.completions)).toBe(before);
  });

  it("excluir conta é tudo ou nada", async () => {
    const before = await count(schema.completions);
    expect(before).toBeGreaterThan(0);
    await breakTable("profiles", "DELETE");
    try {
      await expect(deleteUserData(db, U1)).rejects.toThrow();
    } finally { await fixTable("profiles"); }
    expect(await count(schema.completions)).toBe(before);
    const r = await call("DELETE", "/v1/me");
    expect(r.status).toBe(200);
    expect(await count(schema.completions)).toBe(0);
    expect(await count(schema.xpTransactions)).toBe(0);
  });
});
