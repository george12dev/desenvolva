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
