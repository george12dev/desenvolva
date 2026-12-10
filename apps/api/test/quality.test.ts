/* Limite de pedidos, erros do navegador, monitoramento e cache de conteúdo com versão. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { seedItems } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";
import { memoryLimiter } from "../src/services/limits";

const U = "55555555-5555-4555-8555-555555555555";
let db: Db;
beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const mk = (extra: Partial<Parameters<typeof createApp>[0]> = {}) => createApp({ db: () => ({ db }), verify: async t => (t === "t" ? { id: U, email: "e@x.com" } : null), env: () => ({}), ...extra });
const req = (app: ReturnType<typeof mk>, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  app.request(path, { method, headers: { Authorization: "Bearer t", "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });

describe("limites", () => {
  it("bloqueia ações demais por usuário com 429 e mensagem gentil", async () => {
    const lim = { writes: memoryLimiter(2, 60_000), ip: memoryLimiter(2, 60_000) };
    const app = mk({ limits: () => lim });
    for (let i = 0; i < 2; i++) expect((await req(app, "POST", "/v1/journal", { text: "x" + i })).status).toBe(200);
    const r = await req(app, "POST", "/v1/journal", { text: "demais" });
    expect(r.status).toBe(429);
    expect(((await r.json()) as any).error).toMatch(/Respire/);
    expect((await req(app, "GET", "/v1/state")).status).toBe(200); // leitura não conta
  });
  it("erros do navegador são aceitos sem login e limitados por IP", async () => {
    const lim = { writes: memoryLimiter(99, 60_000), ip: memoryLimiter(1, 60_000) };
    const app = mk({ limits: () => lim });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const h = { Authorization: "", "X-Forwarded-For": "9.9.9.9" };
    expect((await req(app, "POST", "/v1/client-errors", { message: "boom", source: "web" }, h)).status).toBe(200);
    expect(spy.mock.calls.some(c => String(c[0]).includes('"message":"boom"'))).toBe(true);
    expect((await req(app, "POST", "/v1/client-errors", { message: "de novo" }, h)).status).toBe(429);
  });
});

describe("monitoramento", () => {
  it("erro inesperado vira 500 amigável, log estruturado e evento no Sentry", async () => {
    const sent: string[] = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (u: string | URL | Request, init?: RequestInit) => { if (String(u).includes("sentry.test")) { sent.push(String(init?.body)); return new Response("{}"); } return realFetch(u, init); }) as typeof fetch;
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const app = mk({ env: () => ({ SENTRY_DSN: "https://abc@o1.sentry.test/42" }) });
    app.get("/v1/explode", () => { throw new Error("quebrou"); });
    const r = await req(app, "GET", "/v1/explode");
    expect(r.status).toBe(500);
    expect(((await r.json()) as any).error).toMatch(/Já fomos avisados/);
    expect(spy).toHaveBeenCalled();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("quebrou");
    globalThis.fetch = realFetch;
  });
});

describe("conteúdo com versão", () => {
  it("responde 304 com ETag e percebe edição feita por outro servidor em até 5 s", async () => {
    const app = mk();
    const r1 = await app.request("/v1/content");
    const etag = r1.headers.get("ETag")!;
    expect(etag).toMatch(/^"c-/);
    expect((await app.request("/v1/content", { headers: { "If-None-Match": etag } })).status).toBe(304);
    // edição direta no banco (como se viesse de outro isolate): não há invalidateContent aqui
    await db.update(schema.contentItems).set({ data: { ...(seedItems().find(i => i.id === "a1")!.data as object), name: "Caminhada renomeada" }, updatedAt: new Date(Date.now() + 1000) })
      .where(and(eq(schema.contentItems.type, "activity"), eq(schema.contentItems.id, "a1")));
    vi.useFakeTimers({ now: Date.now() + 6_000, toFake: ["Date"] });
    const r2 = await app.request("/v1/content");
    expect(r2.headers.get("ETag")).not.toBe(etag);
    const c = (await r2.json()) as any;
    expect(c.activities.find((a: any) => a.id === "a1").name).toBe("Caminhada renomeada");
  });
});
