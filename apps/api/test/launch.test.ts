/* Aceite LGPD, "Falar com o responsável", contagem anônima e XP só pelo admin. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { CONSENT_VERSION, seedItems, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";

const ADM = "33333333-3333-4333-8333-333333333333";
const U = "44444444-4444-4444-8444-444444444444";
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
    verify: async t => (t === "adm" ? { id: ADM, email: "admin@x.com" } : t === "u" ? { id: U, email: "u@x.com" } : null),
    env: () => ({ ADMIN_EMAILS: "admin@x.com" })
  });
});

const call = async (method: string, path: string, body?: unknown, token: string | null = "u") => {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await app.request(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: (await r.json()) as any };
};
const state = async (token = "u") => (await call("GET", "/v1/state", undefined, token)).json as UserState;

describe("aceite de dados sensíveis", () => {
  it("começa sem aceite e grava quando e qual versão", async () => {
    expect((await state()).profile.consentAt).toBeNull();
    const r = await call("POST", "/v1/me/consent", { version: CONSENT_VERSION });
    expect(r.status).toBe(200);
    const p = (await state()).profile;
    expect(p.consentAt).toBeGreaterThan(Date.now() - 60_000);
    expect(p.consentVersion).toBe(CONSENT_VERSION);
  });
  it("recusa versão que não é a atual", async () => {
    expect((await call("POST", "/v1/me/consent", { version: 99 })).status).toBe(422);
  });
});

describe("falar com o responsável", () => {
  it("aceita mensagem sem login e guarda o e-mail de resposta, se dado", async () => {
    const r = await call("POST", "/v1/contact", { topic: "dados", message: "Quero saber quais dados vocês têm", replyTo: "fora@x.com" }, null);
    expect(r.status).toBe(200);
  });
  it("conectado, usa o e-mail da conta para responder", async () => {
    expect((await call("POST", "/v1/contact", { topic: "sugestao", message: "Mais tarefas para o trabalho" })).status).toBe(200);
  });
  it("robô que preenche o campo-isca não grava nada", async () => {
    expect((await call("POST", "/v1/contact", { topic: "outro", message: "compre agora", website: "spam.com" }, null)).status).toBe(200);
  });
  it("só o admin lê e marca como resolvida", async () => {
    expect((await call("GET", "/v1/admin/messages")).status).toBe(403);
    const r = await call("GET", "/v1/admin/messages", undefined, "adm");
    expect(r.json).toHaveLength(2);
    const mine = r.json.find((m: any) => m.topic === "sugestao");
    expect(mine.replyTo).toBe("u@x.com");
    expect(r.json.find((m: any) => m.topic === "dados").userId).toBeNull();
    expect((await call("PATCH", `/v1/admin/messages/${mine.id}`, { handled: true }, "adm")).status).toBe(200);
    const after = await call("GET", "/v1/admin/messages", undefined, "adm");
    expect(after.json.find((m: any) => m.id === mine.id).handledAt).toBeTruthy();
  });
  it("no máximo 5 por pessoa por dia", async () => {
    for (let i = 0; i < 4; i++) await call("POST", "/v1/contact", { topic: "outro", message: `mensagem ${i} aqui` });
    expect((await call("POST", "/v1/contact", { topic: "outro", message: "mais uma vez" })).status).toBe(429);
  });
  it("excluir a conta apaga as mensagens dela", async () => {
    const before = (await call("GET", "/v1/admin/messages", undefined, "adm")).json.length;
    await call("DELETE", "/v1/me");
    const after = (await call("GET", "/v1/admin/messages", undefined, "adm")).json;
    expect(after.length).toBe(before - 5);
    expect(after.every((m: any) => m.userId !== U)).toBe(true);
  });
});

describe("contagem anônima de uso", () => {
  it("soma por dia e evento, sem login e sem guardar quem mandou", async () => {
    expect((await call("POST", "/v1/usage", { events: ["tela:hoje", "tela:hoje", "hoje:parar"] }, null)).status).toBe(200);
    expect((await call("POST", "/v1/usage", { events: ["tela:hoje"] }, null)).status).toBe(200);
    const r = await call("GET", "/v1/admin/usage", undefined, "adm");
    const get = (e: string) => r.json.rows.find((x: any) => x.event === e)?.count;
    expect(get("tela:hoje")).toBe(3);
    expect(get("hoje:parar")).toBe(1);
    expect(Object.keys(r.json.rows[0]).sort()).toEqual(["count", "day", "event"]);
  });
  it("recusa evento fora da lista", async () => {
    expect((await call("POST", "/v1/usage", { events: ["usuario:abc"] }, null)).status).toBe(422);
  });
});

describe("valores de XP", () => {
  it("ninguém muda a tabela de XP pelo app, nem o admin (docs/specs/xp-vida-real.md)", async () => {
    const full = (n: number) => ({ mindfulness: 20, reflexao: 20, leitura: 10, experimento: 40, seguranca: 30, aprendizado: 20, pratica: n });
    expect((await call("PATCH", "/v1/me", { xpConfig: full(200) }, "adm")).status).toBe(200);
    expect((await state("adm")).profile.xpConfig.pratica).toBe(30);
    expect((await state("adm")).profile.xpConfig.experimento).toBe(50);
    await call("PATCH", "/v1/me", { xpConfig: full(199), name: "Ana" });
    const p = (await state()).profile;
    expect(p.xpConfig.pratica).not.toBe(199);
    expect(p.name).toBe("Ana");
  });
});
