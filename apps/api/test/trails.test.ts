/* Trilhas guiadas (docs/specs/trilhas.md): começar, trocar, pausar e voltar, e o fim marcado sozinho. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { activeTrail, seedItems, TRAILS, trailStatus, type UserState } from "@desenvolva/shared";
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
  app = createApp({ db: () => ({ db }), verify: async t => (t === "t" ? { id: U, email: "e@x.com" } : null), env: () => ({}) });
});
const call = async (method: string, path: string, body?: unknown) => {
  const r = await app.request(path, { method, headers: { Authorization: "Bearer t", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: (await r.json()) as any };
};
const state = async () => (await call("GET", "/v1/state")).json as UserState;
const T = TRAILS[0];
const key = `trilha:${T.id}`;

describe("trilhas", () => {
  it("começar deixa a trilha ativa; trilha que não existe dá 404; não vira missão de mentor", async () => {
    expect((await call("POST", "/v1/trails/nenhuma")).status).toBe(404);
    expect((await call("POST", `/v1/trails/${T.id}`)).status).toBe(200);
    const s = await state();
    expect(s.trails?.[key]?.activeTs).toBeGreaterThan(0);
    expect(s.rpg.quests[key]).toBeUndefined();
    expect(activeTrail(s, TRAILS)?.id).toBe(T.id);
  });
  it("pausar e voltar mantém o que foi feito, sem tirar XP", async () => {
    await call("POST", "/v1/reads/l1");
    const xp = (await state()).xp.reduce((a, x) => a + x.amount, 0);
    expect((await call("POST", `/v1/trails/${T.id}/pause`)).status).toBe(200);
    let s = await state();
    expect(activeTrail(s, TRAILS)).toBeNull();
    expect((await call("POST", `/v1/trails/${T.id}`)).status).toBe(200);
    s = await state();
    expect(activeTrail(s, TRAILS)?.id).toBe(T.id);
    expect(trailStatus(s, T, s.trails![key]).step).toBe(1);
    expect(s.xp.reduce((a, x) => a + x.amount, 0)).toBe(xp);
  });
  it("começar uma trilha pausa a que estava ativa, sem mexer em pausas antigas", async () => {
    const old = new Date(Date.now() - 5 * 864e5);
    await db.insert(schema.questProgress).values([
      { userId: U, mentorId: "trilha:outra", startedAt: old, activeAt: new Date(Date.now() - 1000) },
      { userId: U, mentorId: "trilha:antiga", startedAt: old, activeAt: old, pausedAt: old }
    ]);
    expect((await call("POST", `/v1/trails/${T.id}`)).status).toBe(200);
    const s = await state();
    expect(s.trails!["trilha:outra"].pausedTs).toBeGreaterThanOrEqual(s.trails!["trilha:outra"].activeTs!);
    expect(s.trails!["trilha:antiga"].pausedTs).toBe(old.getTime());
  });
});
