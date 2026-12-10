/* Árvore de habilidades: pontos de classe, desbloqueio e aprofundamento pelo uso real. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { charInfo, jobXp, seedItems, skillTree, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent, newId } from "../src/services/game";

const U = "77777777-7777-4777-8777-777777777777";
let db: Db;
let app: ReturnType<typeof createApp>;
beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
  app = createApp({ db: () => ({ db }), verify: async t => (t === "t" ? { id: U, email: "s@x.com" } : null), env: () => ({}) });
});
const call = async (method: string, path: string, body?: unknown) => {
  const r = await app.request(path, { method, headers: { Authorization: "Bearer t", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: (await r.json()) as any };
};
const state = async () => (await call("GET", "/v1/state")).json as UserState;
const view = async (id: string) => { const s = await state(); return skillTree(s, s.rpg.skills, charInfo(s).pointsFree).find(v => v.skill.id === id)!; };
const breathe = () => call("POST", "/v1/mindfulness", { practiceId: "m1", plannedSecs: 120, secs: 120, note: "" });

describe("árvore de habilidades", () => {
  it("sem pontos no começo", async () => {
    await state();
    const r = await call("POST", "/v1/rpg/skills/ancora");
    expect(r.status).toBe(409);
    expect(r.json.error).toMatch(/Sem pontos/);
  });
  it("cada nível de classe dá um ponto; desbloquear gasta um", async () => {
    await db.insert(schema.xpTransactions).values({ id: newId(), userId: U, amount: jobXp(4), type: "pratica", label: "teste", src: "test", ref: "t", skills: [] });
    const s = await state();
    expect(charInfo(s).pointsFree).toBe(3);
    expect((await call("POST", "/v1/rpg/skills/ancora")).status).toBe(200);
    expect(charInfo(await state()).pointsFree).toBe(2);
    const v = await view("ancora");
    expect(v.tier).toBe(1);
    expect(v.lv).toBe(1);
  });
  it("o nível sobe pelo uso, até o limite da etapa", async () => {
    for (let i = 0; i < 3; i++) await breathe();
    expect((await view("ancora")).lv).toBe(2);
    expect((await call("POST", "/v1/rpg/skills/ancora")).status).toBe(409); // aprofundar pede 8 usos
    for (let i = 0; i < 5; i++) await breathe();
    const v = await view("ancora");
    expect(v.uses).toBe(8);
    expect(v.lv).toBe(2);
    expect(v.canBuy).toBe(true);
    expect((await call("POST", "/v1/rpg/skills/ancora")).status).toBe(200);
    expect((await view("ancora")).lv).toBe(3);
  });
  it("habilidade desconhecida dá 404 e nenhuma ação mexe no XP", async () => {
    const before = (await state()).xp.length;
    expect((await call("POST", "/v1/rpg/skills/nada")).status).toBe(404);
    expect((await state()).xp.length).toBe(before);
  });
});
