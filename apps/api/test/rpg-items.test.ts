/* Equipamento: itens ganhos por conquistas, espaços, encaixe de cartas e dicas. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { gearTips, seedItems, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";

const U = "99999999-9999-4999-8999-999999999999";
let db: Db;
let app: ReturnType<typeof createApp>;
beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
  app = createApp({ db: () => ({ db }), verify: async t => (t === "t" ? { id: U, email: "e@x.com" } : null), env: () => ({}) });
});
const call = async (method: string, path: string, body?: unknown) => {
  const r = await app.request(path, { method, headers: { Authorization: "Bearer t", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: (await r.json()) as any };
};
const state = async () => (await call("GET", "/v1/state")).json as UserState;

describe("equipamento", () => {
  it("a primeira conquista entrega o primeiro item na mesma ação", async () => {
    const r = await call("POST", "/v1/mindfulness", { practiceId: "m1", plannedSecs: 60, secs: 60, note: "" });
    expect(r.json.achievements.map((a: any) => a.id)).toContain("first");
    expect(r.json.rpg.items).toContain("bastao");
    expect((await state()).rpg.items.bastao).toBeGreaterThan(0);
  });
  it("só equipa item que tem, no espaço certo", async () => {
    expect((await call("PUT", "/v1/rpg/equipment", { slot: "mao", itemId: "luvas" })).status).toBe(404);
    expect((await call("PUT", "/v1/rpg/equipment", { slot: "cabeca", itemId: "bastao" })).status).toBe(422);
    expect((await call("PUT", "/v1/rpg/equipment", { slot: "mao", itemId: "bastao" })).status).toBe(200);
    expect((await state()).rpg.equipment.mao).toBe("bastao");
  });
  it("encaixa carta em item com encaixe e mostra a resposta junto com a dica", async () => {
    for (let i = 0; i < 4; i++) await call("POST", "/v1/mindfulness", { practiceId: "m1", plannedSecs: 60, secs: 60, note: "" });
    let s = await state();
    expect(s.rpg.items.faixa).toBeTruthy(); // conquista mind5
    await call("POST", "/v1/rpg/thoughts", { monsterId: "remoedor", response: "uma frase de aprendizado e sigo" });
    expect((await call("PUT", "/v1/rpg/sockets", { itemId: "bastao", index: 0, monsterId: "remoedor" })).status).toBe(422); // sem encaixe
    expect((await call("PUT", "/v1/rpg/sockets", { itemId: "faixa", index: 0, monsterId: "leitor" })).status).toBe(404); // sem a carta
    expect((await call("PUT", "/v1/rpg/sockets", { itemId: "faixa", index: 0, monsterId: "remoedor" })).status).toBe(200);
    await call("PUT", "/v1/rpg/equipment", { slot: "cabeca", itemId: "faixa" });
    s = await state();
    const tips = gearTips(s.rpg, "mind");
    expect(tips.map(t => t.item.id).sort()).toEqual(["bastao", "faixa"]);
    expect(tips.find(t => t.item.id === "faixa")!.cards[0].response).toMatch(/uma frase/);
    expect(gearTips(s.rpg, "experiment").map(t => t.item.id)).toEqual(["bastao"]);
  });
  it("itens ganhos nunca são perdidos e equipar não mexe no XP", async () => {
    const s = await state();
    const xp = s.xp.length;
    await call("PUT", "/v1/rpg/equipment", { slot: "mao", itemId: null });
    const s2 = await state();
    expect(s2.rpg.equipment.mao).toBeUndefined();
    expect(s2.rpg.items.bastao).toBeTruthy();
    expect(s2.xp.length).toBe(xp);
  });
});
