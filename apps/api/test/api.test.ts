/* Testes de integração da API com Postgres em memória (PGlite). */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { seedItems, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";

const U1 = "11111111-1111-4111-8111-111111111111";
const U2 = "22222222-2222-4222-8222-222222222222";
let db: Db;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  const pg = new PGlite();
  const d = drizzle(pg, { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
  app = createApp({
    db: () => ({ db }),
    verify: async t => (t === "t1" ? { id: U1, email: "admin@x.com" } : t === "t2" ? { id: U2, email: "b@x.com" } : null),
    env: () => ({ ADMIN_EMAILS: "admin@x.com", WEB_ORIGIN: "http://localhost:3000" })
  });
});

const call = async (method: string, path: string, body?: unknown, token = "t1") => {
  const r = await app.request(path, { method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: (await r.json()) as any };
};
const state = async (token = "t1") => (await call("GET", "/v1/state", undefined, token)).json as UserState;

describe("API", () => {
  it("exige login", async () => {
    expect((await call("GET", "/v1/state", undefined, "x")).status).toBe(401);
  });
  it("entrega conteúdo sem login", async () => {
    const r = await app.request("/v1/content");
    const c = await r.json() as any;
    expect(c.activities.length).toBeGreaterThan(10);
  });
  it("cria perfil no primeiro acesso, sem livros", async () => {
    const s = await state();
    expect(s.profile.isAdmin).toBe(true);
    expect(s).not.toHaveProperty("books");
    expect(s.xp).toHaveLength(0);
  });
  it("concluir missão concede XP com transações auditáveis", async () => {
    const r = await call("POST", "/v1/activities/a1/complete", { note: "aprendi", safety: true });
    expect(r.status).toBe(200);
    expect(r.json.xp).toBe(30 + 15 + 20); // prática + aprendizado + hábito de proteção (docs/specs/xp-vida-real.md)
    expect(r.json.achievements.map((a: any) => a.id)).toContain("first");
    const s = await state();
    expect(s.xp).toHaveLength(3);
    expect(s.completions).toHaveLength(1);
    // a resposta da ação já traz o estado novo, igual ao de /v1/state
    expect(r.json.state).toEqual(s);
    expect(typeof s.completions[0].ts).toBe("number");
  });
  it("nota de autoestima não muda o XP e há limite diário", async () => {
    const a = await call("POST", "/v1/journal", { text: "dia difícil", selfEsteem: 2, confidence: 1 });
    const b = await call("POST", "/v1/journal", { text: "dia bom", selfEsteem: 9, confidence: 9 });
    expect(a.json.xp).toBe(b.json.xp);
    await call("POST", "/v1/journal", { text: "3" });
    expect((await call("POST", "/v1/journal", { text: "4" })).json.xp).toBe(0);
  });
  it("experimento planejado e depois concluído", async () => {
    const plan = await call("POST", "/v1/experiments", { situation: "Shopping", prediction: "Vão rir", beliefBefore: 70, safety: ["Evitar olhar"], tryBehavior: "Olhar livre", plan: "Andar 10 min", diff: 1 });
    expect(plan.json.xp).toBe(10);
    const res = await call("POST", `/v1/experiments/${plan.json.id}/result`, { facts: "Nada", learning: "Posso andar", happened: "nao", beliefAfter: 30, safetyDropped: true });
    expect(res.json.xp).toBe(50 + 15 + 20);
    expect((await call("POST", `/v1/experiments/${plan.json.id}/result`, {})).status).toBe(409);
    const s = await state();
    expect(s.experiments[0]).toMatchObject({ status: "concluido", beliefBefore: 70, beliefAfter: 30 });
  });
  it("experimento guarda o dia planejado (opcional)", async () => {
    const plan = await call("POST", "/v1/experiments", { situation: "Fila", prediction: "Alguém comenta", tryBehavior: "Sem celular", plan: "Esperar", planDay: "2030-01-15" });
    expect((await state()).experiments.find((e: { id: string }) => e.id === plan.json.id)).toMatchObject({ planDay: "2030-01-15" });
    expect((await call("POST", "/v1/experiments", { situation: "F", prediction: "p", tryBehavior: "t", plan: "p", planDay: "amanhã" })).status).toBe(422);
  });
  it("valida a entrada", async () => {
    expect((await call("POST", "/v1/experiments", { situation: "" })).status).toBe(422);
  });
  it("leitura só rende XP uma vez", async () => {
    expect((await call("POST", "/v1/reads/l1")).json.xp).toBe(5);
    expect((await call("POST", "/v1/reads/l1")).json.xp).toBe(0);
  });
  it("dados de um usuário não aparecem para outro", async () => {
    const s2 = await state("t2");
    expect(s2.xp).toHaveLength(0);
    const inv = await call("POST", "/v1/inventory", { category: "qualidades", text: "leal" });
    expect((await call("DELETE", `/v1/inventory/${inv.json.id}`, undefined, "t2")).status).toBe(200);
    expect((await state()).inventory).toHaveLength(1);
  });
  it("admin edita conteúdo e não-admin não", async () => {
    const item = { id: "a1", module: "A", name: "Caminhada nova", skills: ["atencao"], type: "pratica", period: "diaria", diff: 1, dur: 10, ctx: "rua", desc: "d", goal: "g", steps: ["s"] };
    expect((await call("PUT", "/v1/admin/content/activity/a1", { data: item }, "t2")).status).toBe(403);
    expect((await call("PUT", "/v1/admin/content/activity/a1", { data: item })).status).toBe(200);
    const c = await (await app.request("/v1/content")).json() as any;
    expect(c.activities.find((a: any) => a.id === "a1").name).toBe("Caminhada nova");
  });
  it("importa o JSON do v1 sem duplicar", async () => {
    const legacy = { v: 1, prefs: { name: "George" }, xp: [{ id: "lx1", ts: 1700000000000, amt: 20, type: "mindfulness", label: "Respiração", src: "mind", ref: "m1", skills: ["mindful"] }], done: [], exps: [], mind: [{ id: "lm1", ts: 1700000000000, pid: "m1", planned: 300, secs: 300, note: "" }], journal: [], inv: [], rlog: [], notes: [], reads: {}, books: [{ id: "b1", title: "x", author: "y", unit: "páginas", total: 320, cur: 50 }], quests: [] };
    expect((await call("POST", "/v1/import", legacy, "t2")).status).toBe(200);
    await call("POST", "/v1/import", legacy, "t2");
    const s = await state("t2");
    expect(s.profile.name).toBe("George");
    expect(s.mindfulness).toHaveLength(1);
    expect(s).not.toHaveProperty("books");
    expect((await call("POST", "/v1/books", { title: "x", total: 10 }, "t2")).status).toBe(404);
  });
  it("exclui todos os dados do usuário", async () => {
    await call("DELETE", "/v1/me", undefined, "t2");
    const rows = await db.select().from(schema.xpTransactions);
    expect(rows.every(r => r.userId !== U2)).toBe(true);
  });

  it("pergunta da quinzena: sem XP, responder de novo no mesmo dia corrige, e sai na exclusão", async () => {
    const xpBefore = (await state("t2")).xp.length;
    const a = await call("POST", "/v1/checkins", { score: 7 }, "t2");
    expect(a.status).toBe(200);
    expect(a.json.xp).toBe(0);
    const b = await call("POST", "/v1/checkins", { score: 5 }, "t2");
    expect(b.json.id).toBe(a.json.id);
    const st = await state("t2");
    expect(st.checkins.map(c => c.score)).toEqual([5]);
    expect(st.xp.length).toBe(xpBefore);
    expect((await call("POST", "/v1/checkins", { score: 11 }, "t2")).status).toBe(422);
    await call("DELETE", "/v1/me", undefined, "t2");
    expect((await db.select().from(schema.checkins)).every(r => r.userId !== U2)).toBe(true);
  });
  it("como estou agora: sem XP, vários no dia, humor opcional, e sai na exclusão", async () => {
    const xpBefore = (await state("t1")).xp.length;
    const a = await call("POST", "/v1/moods", { anxiety: 7 });
    expect(a.status).toBe(200);
    expect(a.json.xp).toBe(0);
    expect((await call("POST", "/v1/moods", { anxiety: 3, mood: 4 })).status).toBe(200);
    const st = await state("t1");
    expect(st.moods!.map(m => [m.anxiety, m.mood])).toEqual([[7, null], [3, 4]]);
    expect(st.xp.length).toBe(xpBefore);
    expect((await call("POST", "/v1/moods", { anxiety: 11 })).status).toBe(422);
    expect((await call("POST", "/v1/moods", { anxiety: 5, mood: 6 })).status).toBe(422);
    for (let i = 0; i < 28; i++) await call("POST", "/v1/moods", { anxiety: 1 });
    expect((await call("POST", "/v1/moods", { anxiety: 1 })).status).toBe(429);
    await call("DELETE", "/v1/me");
    expect((await db.select().from(schema.moods)).every(r => r.userId !== U1)).toBe(true);
  });
});
