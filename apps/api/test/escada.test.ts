/* Escada de desafios (docs/specs/escada-de-desafios.md): escolher um desafio vira a tarefa de hoje. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { challenges, buildContent, dayPlan, seedItems, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";

const U = "66666666-6666-4666-8666-666666666666";
let db: Db;
beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
});
const app = () => createApp({ db: () => ({ db }), verify: async t => (t === "t" ? { id: U, email: "e@x.com" } : null), env: () => ({}) });
const req = (method: string, path: string, body?: unknown) =>
  app().request(path, { method, headers: { Authorization: "Bearer t", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });

describe("escada de desafios", () => {
  it("o desafio escolhido vira a tarefa de hoje; outra sugestão desfaz; o que não é desafio é recusado", async () => {
    const content = buildContent(null);
    const pick = challenges(content).find(a => a.diff === 1)!;
    expect((await req("POST", "/v1/me/pick", { id: pick.id })).status).toBe(200);
    let st = (await (await req("GET", "/v1/state")).json()) as UserState;
    expect(st.profile.reroll.pick).toBe(pick.id);
    expect(dayPlan(st, content)[0].id).toBe(pick.id);

    expect((await req("POST", "/v1/me/reroll")).status).toBe(200);
    st = (await (await req("GET", "/v1/state")).json()) as UserState;
    expect(st.profile.reroll.pick).toBeUndefined();

    const notChallenge = content.activities.find(a => !a.challenge && a.module !== "A")!;
    expect((await req("POST", "/v1/me/pick", { id: notChallenge.id })).status).toBe(404);
  });
});

describe("quanto você ficou se vigiando (docs/specs/quanto-me-vigiei.md)", () => {
  it("guarda a resposta só nos desafios de atenção, e não muda o XP", async () => {
    const before = (await (await req("GET", "/v1/state")).json()) as UserState;
    expect((await req("POST", "/v1/activities/a18/complete", { watch: 7 })).status).toBe(200);
    const xpWith = ((await (await req("GET", "/v1/state")).json()) as UserState).xp.length - before.xp.length;
    expect((await req("POST", "/v1/activities/a18/complete", {})).status).toBe(200);
    expect((await req("POST", "/v1/activities/e10/complete", { watch: 3 })).status).toBe(200);
    expect((await req("POST", "/v1/activities/a18/complete", { watch: 11 })).status).toBe(422);
    const st = (await (await req("GET", "/v1/state")).json()) as UserState;
    expect(st.completions.filter(c => c.activityId === "a18").map(c => c.watch ?? null).sort()).toEqual([7, null]);
    expect(st.completions.find(c => c.activityId === "e10")?.watch ?? null).toBeNull();
    expect(xpWith).toBe(1); // a resposta não dá XP extra
  });
});

describe("XP de tarefa só uma vez por dia (docs/specs/tarefa-uma-vez-por-dia.md)", () => {
  it("concluir a mesma tarefa de novo no mesmo dia grava, mas não dá XP", async () => {
    const xpOf = async () => ((await (await req("GET", "/v1/state")).json()) as UserState).xp.filter(t => t.ref === "a1").length;
    const r1 = await (await req("POST", "/v1/activities/a1/complete", {})).json() as { xp: number };
    expect(r1.xp).toBeGreaterThan(0);
    const r2 = await (await req("POST", "/v1/activities/a1/complete", { note: "de novo" })).json() as { xp: number };
    expect(r2.xp).toBe(0);
    expect(await xpOf()).toBe(1);
    const st = (await (await req("GET", "/v1/state")).json()) as UserState;
    expect(st.completions.filter(c => c.activityId === "a1")).toHaveLength(2);
  });
  it("desafio feito como experimento conta como desafio feito, com o XP do experimento (docs/specs/experimento-dois-momentos.md)", async () => {
    const content = buildContent(null);
    const ch = challenges(content).find(a => a.diff === 2)!;
    const before = (await (await req("GET", "/v1/state")).json()) as UserState;
    const plan = await (await req("POST", "/v1/experiments", { situation: ch.name, prediction: "Vão reparar", tryBehavior: ch.name, plan: ch.name, useBelief: false, activityId: ch.id })).json() as { id: string };
    let st = (await (await req("GET", "/v1/state")).json()) as UserState;
    expect(st.experiments.find(e => e.id === plan.id)?.activityId).toBe(ch.id);
    expect((await req("POST", `/v1/experiments/${plan.id}/result`, { happened: "nao", learning: "Ninguém reparou" })).status).toBe(200);
    st = (await (await req("GET", "/v1/state")).json()) as UserState;
    expect(st.completions.filter(c => c.activityId === ch.id).length).toBe(before.completions.filter(c => c.activityId === ch.id).length + 1);
    const xp = st.xp.filter(t => t.ref === plan.id).map(t => t.type).sort();
    expect(xp).toEqual(["aprendizado", "experimento", "reflexao"]);
    expect(st.xp.some(t => t.ref === ch.id && t.ts > Date.now() - 60_000)).toBe(false);
  });
});
