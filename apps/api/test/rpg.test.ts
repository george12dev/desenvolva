/* Camada RPG: personagem, níveis de base e de classe, avanço e reescolha de classe. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { baseXp, charInfo, jobXp, seedItems, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent, newId } from "../src/services/game";

const U = "66666666-6666-4666-8666-666666666666";
let db: Db;
let app: ReturnType<typeof createApp>;
beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
  app = createApp({ db: () => ({ db }), verify: async t => (t === "t" ? { id: U, email: "r@x.com" } : null), env: () => ({}) });
});
const call = async (method: string, path: string, body?: unknown) => {
  const r = await app.request(path, { method, headers: { Authorization: "Bearer t", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: (await r.json()) as any };
};
const state = async () => (await call("GET", "/v1/state")).json as UserState;
/** XP de teste gravado direto no banco (como se viesse de muitas práticas). */
const addXp = (amount: number) => db.insert(schema.xpTransactions).values({ id: newId(), userId: U, amount, type: "pratica", label: "teste", src: "test", ref: "t", skills: ["atencao"] });

describe("personagem", () => {
  it("começa como Aprendiz, com todo o XP anterior valendo como XP de classe", async () => {
    await call("GET", "/v1/state");
    await addXp(300);
    const s = await state();
    expect(s.rpg.character.classId).toBe("aprendiz");
    expect(s.profile.rpgHidden).toBe(false);
    const i = charInfo(s);
    expect(i.total).toBe(300);
    expect(i.base.n).toBeGreaterThan(1);
    expect(i.job.n).toBeGreaterThan(1);
    expect(i.canAdvance).toBe(false);
  });
  it("não deixa escolher classe antes do nível 10 de Aprendiz", async () => {
    const r = await call("POST", "/v1/rpg/class", { classId: "andarilho" });
    expect(r.status).toBe(409);
    expect(r.json.error).toMatch(/nível de classe 10/);
  });
  it("uma ação avisa a subida de nível e quando a classe fica disponível", async () => {
    await addXp(jobXp(10) - 300 - 5);
    const r = await call("POST", "/v1/journal", { text: "registro" });
    expect(r.status).toBe(200);
    expect(r.json.rpg.job).toBe(10);
    expect(r.json.rpg.advance).toBe(true);
  });
  it("escolhe a primeira classe; o XP de classe recomeça e nada se perde", async () => {
    expect((await call("POST", "/v1/rpg/class", { classId: "cartografo" })).status).toBe(422); // segunda classe direto, não
    const before = charInfo(await state());
    const r = await call("POST", "/v1/rpg/class", { classId: "andarilho" });
    expect(r.status).toBe(200);
    const s = await state();
    const i = charInfo(s);
    expect(i.cls.id).toBe("andarilho");
    expect(i.job.n).toBe(1);
    expect(i.total).toBe(before.total);
    expect(i.base.n).toBe(before.base.n);
    expect(i.skillPoints).toBe(9);
    expect(i.canRepick).toBe(true);
  });
  it("permite uma única reescolha, sem perder o XP de classe", async () => {
    await addXp(200);
    const job = charInfo(await state()).job.n;
    expect((await call("POST", "/v1/rpg/class/repick", { classId: "guardiao" })).status).toBe(200);
    const s = await state();
    expect(s.rpg.character.classId).toBe("guardiao");
    expect(charInfo(s).job.n).toBe(job);
    expect((await call("POST", "/v1/rpg/class/repick", { classId: "erudito" })).status).toBe(409);
  });
  it("não existe troca livre de classe", async () => {
    expect((await call("POST", "/v1/rpg/class", { classId: "erudito" })).status).toBe(422);
  });
  it("avança para a segunda classe no nível 40 e guarda o nível final da primeira", async () => {
    await addXp(jobXp(42));
    const blocked = await call("POST", "/v1/rpg/class", { classId: "paladino" });
    expect(blocked.status).toBe(409);
    expect(blocked.json.error).toMatch(/chefe/);
    const b = await call("POST", "/v1/rpg/bosses", { region: "jardim", title: "Aceitar elogio", steps: ["um", "dois", "três"] });
    for (const i of [0, 1, 2]) expect((await call("POST", `/v1/rpg/bosses/${b.json.id}/steps/${i}`, { prediction: "vai dar errado" })).status).toBe(200);
    const r = await call("POST", "/v1/rpg/class", { classId: "paladino" });
    expect(r.status).toBe(200);
    const s = await state();
    expect(s.rpg.character.firstClassId).toBe("guardiao");
    expect(s.rpg.character.firstClassLevel).toBeGreaterThanOrEqual(42);
    const i = charInfo(s);
    expect(i.cls.tier).toBe(2);
    expect(i.skillPoints).toBe(9 + (s.rpg.character.firstClassLevel! - 1));
  });
  it("esconde o RPG pelo perfil e apaga o personagem junto com a conta", async () => {
    await call("PATCH", "/v1/me", { rpgHidden: true });
    expect((await state()).profile.rpgHidden).toBe(true);
    await call("DELETE", "/v1/me");
    expect(await db.select().from(schema.characters).where(eq(schema.characters.userId, U))).toHaveLength(0);
  });
  it("curvas sobem sempre", () => {
    for (let n = 2; n <= 99; n++) expect(baseXp(n)).toBeGreaterThan(baseXp(n - 1));
    expect(baseXp(99)).toBe(36629);
  });
});
