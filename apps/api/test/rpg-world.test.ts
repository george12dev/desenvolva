/* Mundo: chefes (situações reais escolhidas) e mentores (missões sem prazo). */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { bossHp, charInfo, seedItems, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";

const U = "77777777-7777-4777-8777-777777777777";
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

describe("chefes", () => {
  let id = "";
  it("cria um chefe com escada de 3 a 5 degraus", async () => {
    expect((await call("POST", "/v1/rpg/bosses", { region: "vale", title: "Pergunta", steps: ["a", "b"] })).status).toBe(422);
    const r = await call("POST", "/v1/rpg/bosses", { region: "vale", title: "Fazer uma pergunta na reunião", steps: ["anotar", "chat", "voz alta"] });
    expect(r.status).toBe(200);
    id = r.json.id;
    const b = (await state()).rpg.bosses[0];
    expect(b.title).toMatch(/pergunta/);
    expect(bossHp(b)).toBe(3);
  });
  it("enfrentar um degrau vira experimento concluído e dá XP, sem medir ansiedade", async () => {
    const before = (await state()).xp.reduce((a, x) => a + x.amount, 0);
    const r = await call("POST", `/v1/rpg/bosses/${id}/steps/0`, { prediction: "vão achar estranho", facts: "ninguém reagiu", learning: "dá pra anotar", safetyDropped: false });
    expect(r.status).toBe(200);
    const s = await state();
    expect(s.xp.reduce((a, x) => a + x.amount, 0)).toBeGreaterThan(before);
    const e = s.experiments.find(e => e.id === r.json.id)!;
    expect(e.status).toBe("concluido");
    expect(e.situation).toBe("anotar");
    expect(bossHp(s.rpg.bosses[0])).toBe(2);
    expect((await call("POST", `/v1/rpg/bosses/${id}/steps/9`, { prediction: "x" })).status).toBe(404);
  });
  it("pode repetir um degrau; vencer todos derruba o chefe e entrega o item da região", async () => {
    expect((await call("POST", `/v1/rpg/bosses/${id}/steps/0`, { prediction: "de novo" })).status).toBe(200);
    expect(bossHp((await state()).rpg.bosses[0])).toBe(2);
    await call("POST", `/v1/rpg/bosses/${id}/steps/1`, { prediction: "x" });
    const r = await call("POST", `/v1/rpg/bosses/${id}/steps/2`, { prediction: "x" });
    expect(r.json.rpg.items).toContain("botas-vale");
    const s = await state();
    expect(s.rpg.bosses[0].defeatedTs).toBeGreaterThan(0);
    expect(charInfo(s).needsBoss).toBe(false);
  });
  it("desistir de um chefe mantém itens e XP", async () => {
    const xp = (await state()).xp.length;
    await call("DELETE", `/v1/rpg/bosses/${id}`);
    const s = await state();
    expect(s.rpg.bosses).toHaveLength(0);
    expect(s.rpg.items["botas-vale"]).toBeTruthy();
    expect(s.xp.length).toBe(xp);
  });
});

describe("mentores", () => {
  it("aceitar conta só a partir de agora; cumprir as três missões entrega o item", async () => {
    await call("POST", "/v1/mindfulness", { practiceId: "m1", plannedSecs: 60, secs: 60, note: "" });
    expect((await call("POST", "/v1/rpg/quests/ninguem")).status).toBe(404);
    expect((await call("POST", "/v1/rpg/quests/lia")).status).toBe(200);
    let s = await state();
    expect(s.rpg.quests.lia.doneTs).toBeNull();
    await call("POST", "/v1/mindfulness", { practiceId: "m1", plannedSecs: 60, secs: 60, note: "" });
    await call("POST", "/v1/mindfulness", { practiceId: "m4", plannedSecs: 60, secs: 60, note: "" });
    s = await state();
    expect(s.rpg.quests.lia.doneTs).toBeNull(); // falta registrar um pensamento
    const r = await call("POST", "/v1/rpg/thoughts", { monsterId: "remoedor", response: "noto e volto" });
    expect(r.json.rpg.items).toContain("lanterna");
    s = await state();
    expect(s.rpg.quests.lia.doneTs).toBeGreaterThan(0);
  });
});

describe("Campo de Treino e mestres de classe", () => {
  it("o Campo de Treino é para todos e entrega a Fita de Aprendiz", async () => {
    expect((await call("POST", "/v1/rpg/quests/nina")).status).toBe(200);
    expect((await call("POST", "/v1/activities/a1/complete", { note: "", safety: false })).status).toBe(200);
    expect((await call("POST", "/v1/mindfulness", { practiceId: "m1", plannedSecs: 60, secs: 60, note: "" })).status).toBe(200);
    const r = await call("POST", "/v1/rpg/thoughts", { monsterId: "peneira", response: "Também teve a parte boa." });
    expect(r.status).toBe(200);
    const s = await state();
    expect(s.rpg.quests.nina.doneTs).toBeGreaterThan(0);
    expect(s.rpg.items.fita).toBeGreaterThan(0);
    expect(s.rpg.cards.peneira).toBeTruthy(); // monstro novo dá carta como os outros
  });
  it("mestre de outra classe não aceita (ainda Aprendiz, nenhum mestre)", async () => {
    expect((await call("POST", "/v1/rpg/quests/iara")).status).toBe(403);
  });
});
