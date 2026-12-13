/* Bestiário: registrar pensamentos, cartas e limite diário de XP. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { seedItems, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";

const U = "88888888-8888-4888-8888-888888888888";
let db: Db;
let app: ReturnType<typeof createApp>;
beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
  app = createApp({ db: () => ({ db }), verify: async t => (t === "t" ? { id: U, email: "b@x.com" } : null), env: () => ({}) });
});
const call = async (method: string, path: string, body?: unknown) => {
  const r = await app.request(path, { method, headers: { Authorization: "Bearer t", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: (await r.json()) as any };
};
const state = async () => (await call("GET", "/v1/state")).json as UserState;


describe("bestiário", () => {
  it("registrar pensamento dá XP de reflexão e a carta na primeira vitória", async () => {
    const r = await call("POST", "/v1/rpg/thoughts", { monsterId: "holofote", thought: "todos viram que fiquei vermelho", response: "a maioria estava olhando o celular", kind: "visao" });
    expect(r.status).toBe(200);
    expect(r.json.xp).toBeGreaterThan(0);
    const s = await state();
    expect(s.rpg.thoughts).toHaveLength(1);
    expect(s.rpg.cards.holofote).toBe(s.rpg.thoughts[0].id);
    expect(s.xp.at(-1)!.label).toBe("Pensamento nomeado: Holofote");
  });
  it("a carta continua com a primeira resposta até você escolher outra", async () => {
    await call("POST", "/v1/rpg/thoughts", { monsterId: "holofote", response: "fui ao mercado mesmo assim", kind: "acao" });
    let s = await state();
    const [first, second] = s.rpg.thoughts;
    expect(s.rpg.cards.holofote).toBe(first.id);
    expect((await call("PUT", "/v1/rpg/cards/holofote", { thoughtId: second.id })).status).toBe(200);
    s = await state();
    expect(s.rpg.cards.holofote).toBe(second.id);
    expect((await call("PUT", "/v1/rpg/cards/leitor", { thoughtId: second.id })).status).toBe(404);
  });
  it("limite diário: depois de 3 registros, o pensamento é guardado sem XP", async () => {
    await call("POST", "/v1/rpg/thoughts", { monsterId: "critico", response: "eu falaria com um amigo com mais calma" });
    const r = await call("POST", "/v1/rpg/thoughts", { monsterId: "deveria", response: "eu gostaria, não deveria" });
    expect(r.status).toBe(200);
    expect(r.json.xp).toBe(0);
    expect((await state()).rpg.thoughts).toHaveLength(4);
  });
  it("apagar a resposta da carta passa a carta para outra; o XP fica", async () => {
    const s = await state();
    const xp = s.xp.length;
    const card = s.rpg.cards.holofote;
    await call("DELETE", `/v1/rpg/thoughts/${card}`);
    const s2 = await state();
    expect(s2.rpg.cards.holofote).toBeTruthy();
    expect(s2.rpg.cards.holofote).not.toBe(card);
    expect(s2.xp.length).toBe(xp);
    await call("DELETE", `/v1/rpg/thoughts/${s2.rpg.cards.holofote}`);
    expect((await state()).rpg.cards.holofote).toBeUndefined();
  });
  it("monstro desconhecido e resposta vazia são recusados", async () => {
    expect((await call("POST", "/v1/rpg/thoughts", { monsterId: "pessoa", response: "x" })).status).toBe(404);
    expect((await call("POST", "/v1/rpg/thoughts", { monsterId: "leitor", response: "" })).status).toBe(422);
  });
  it("situação que nem aconteceu também vale como registro", async () => {
    const r = await call("POST", "/v1/rpg/thoughts", { monsterId: "ensaiador", response: "a apresentação foi adiada; percebi que me preocupei por algo que nem chegou", kind: "nada" });
    expect(r.status).toBe(200);
    const s = await state();
    expect(s.rpg.thoughts.at(-1)!.kind).toBe("nada");
    expect(s.rpg.cards.ensaiador).toBe(s.rpg.thoughts.at(-1)!.id);
  });
  it("pensamento livre, sem monstro: guarda, dá o mesmo XP e não cria carta", async () => {
    const before = Object.keys((await state()).rpg.cards).length;
    const r = await call("POST", "/v1/rpg/thoughts", { thought: "não sei o que pensar do trabalho", response: "anotei e fui caminhar", kind: "acao" });
    expect(r.status).toBe(200);
    const s = await state();
    expect(s.rpg.thoughts.at(-1)!.monsterId).toBe("");
    expect(Object.keys(s.rpg.cards)).toHaveLength(before);
    expect(s.rpg.cards[""]).toBeUndefined();
    expect((await call("DELETE", `/v1/rpg/thoughts/${s.rpg.thoughts.at(-1)!.id}`)).status).toBe(200);
  });
});
