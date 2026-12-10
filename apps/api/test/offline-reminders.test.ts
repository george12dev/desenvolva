/* Fila offline (hora do aparelho e chave única), lembretes e inscrições de notificação. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { seedItems, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";
import { isDue, localClock } from "../src/services/reminders";

const U = "33333333-3333-4333-8333-333333333333";
let db: Db;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
  app = createApp({ db: () => ({ db }), verify: async t => (t === "t" ? { id: U, email: "c@x.com" } : null), env: () => ({}) });
});

const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
  const r = await app.request(path, { method, headers: { Authorization: "Bearer t", "Content-Type": "application/json", ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, json: (await r.json()) as any };
};
const state = async () => (await call("GET", "/v1/state")).json as UserState;

describe("fila offline", () => {
  it("usa a hora do aparelho quando é recente", async () => {
    const t = Date.now() - 3 * 3600e3;
    const r = await call("POST", "/v1/mindfulness", { practiceId: "m1", plannedSecs: 120, secs: 120, note: "" }, { "X-Client-Time": String(t) });
    expect(r.status).toBe(200);
    const s = await state();
    expect(Math.abs(s.mindfulness[0].ts - t)).toBeLessThan(1000);
  });
  it("ignora hora do aparelho antiga demais ou no futuro", async () => {
    await call("POST", "/v1/journal", { text: "um", prompt: "" }, { "X-Client-Time": String(Date.now() - 30 * 864e5) });
    await call("POST", "/v1/journal", { text: "dois", prompt: "" }, { "X-Client-Time": String(Date.now() + 864e5) });
    const s = await state();
    for (const j of s.journal) expect(Date.now() - j.ts).toBeLessThan(60_000);
  });
  it("não duplica quando a mesma chave é reenviada", async () => {
    const before = (await state()).inventory.length;
    const h = { "Idempotency-Key": "abc-123" };
    const a = await call("POST", "/v1/inventory", { category: "qualidades", text: "paciente" }, h);
    const b = await call("POST", "/v1/inventory", { category: "qualidades", text: "paciente" }, h);
    expect(a.status).toBe(200);
    expect(b.json.duplicate).toBe(true);
    expect((await state()).inventory.length).toBe(before + 1);
  });
});

describe("lembretes", () => {
  it("salva preferências e devolve no estado", async () => {
    const r = await call("PATCH", "/v1/me", { reminder: { enabled: true, time: "08:30", days: [1, 3, 5] } });
    expect(r.status).toBe(200);
    expect((await state()).profile.reminder).toEqual({ enabled: true, time: "08:30", days: [1, 3, 5] });
    expect((await call("PATCH", "/v1/me", { reminder: { enabled: true, time: "25:00", days: [] } })).status).toBe(422);
  });
  it("calcula horário no fuso e só manda dentro da janela, uma vez por dia", () => {
    const now = new Date("2026-12-09T22:10:00Z"); // quarta, 19:10 em São Paulo
    expect(localClock("America/Sao_Paulo", now)).toEqual({ minutes: 19 * 60 + 10, weekday: 3 });
    const r = { enabled: true, time: "19:00", days: [3] };
    expect(isDue(r, "America/Sao_Paulo", now, "")).toBe(true);
    expect(isDue(r, "America/Sao_Paulo", now, "2026-12-09")).toBe(false);
    expect(isDue({ ...r, days: [4] }, "America/Sao_Paulo", now, "")).toBe(false);
    expect(isDue({ ...r, time: "16:00" }, "America/Sao_Paulo", now, "")).toBe(false);
    expect(isDue({ ...r, enabled: false }, "America/Sao_Paulo", now, "")).toBe(false);
  });
  it("inscreve e remove aparelho; sem chaves VAPID o teste avisa", async () => {
    const sub = { endpoint: "https://push.example.com/abc", keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" } };
    expect((await call("PUT", "/v1/push", sub)).status).toBe(200);
    expect((await call("GET", "/v1/push/key")).json.key).toBeNull();
    expect((await call("POST", "/v1/push/test")).status).toBe(409);
    expect((await call("DELETE", "/v1/push", { endpoint: sub.endpoint })).status).toBe(200);
  });
});

describe("envio de push", () => {
  it("assina com VAPID e entrega no endpoint do aparelho; cron respeita o horário e quem já praticou", async () => {
    // o "serviço de push" do navegador: intercepta o fetch para https://push.test
    const got: { auth?: string | null; len: number }[] = [];
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).startsWith("https://push.test/")) {
        got.push({ auth: new Headers(init?.headers).get("authorization"), len: (init?.body as ArrayBuffer).byteLength });
        return new Response(null, { status: 201 });
      }
      return realFetch(url, init);
    }) as typeof fetch;
    const b64u = (b: ArrayBuffer) => Buffer.from(b).toString("base64url");
    // chaves VAPID do servidor
    const vapid = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const jwk = await crypto.subtle.exportKey("jwk", vapid.privateKey);
    const pub = b64u(await crypto.subtle.exportKey("raw", vapid.publicKey));
    // chaves do "aparelho"
    const dev = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    const p256dh = b64u(await crypto.subtle.exportKey("raw", dev.publicKey));
    const auth = b64u(crypto.getRandomValues(new Uint8Array(16)).buffer);
    const env = { VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_JWK: JSON.stringify(jwk), VAPID_CONTACT: "mailto:t@x.com" };
    const U4 = "44444444-4444-4444-8444-444444444444";
    const app2 = createApp({ db: () => ({ db }), verify: async t => (t === "u4" ? { id: U4, email: "d@x.com" } : null), env: () => env });
    const req = (method: string, path: string, body?: unknown) => app2.request(path, { method, headers: { Authorization: "Bearer u4", "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });

    expect(((await (await req("GET", "/v1/push/key")).json()) as any).key).toBe(pub);
    expect((await req("PUT", "/v1/push", { endpoint: "https://push.test/sub/1", keys: { p256dh, auth } })).status).toBe(200);
    const t = await req("POST", "/v1/push/test");
    expect(t.status).toBe(200);
    expect(got).toHaveLength(1);
    expect(got[0].auth).toMatch(/^vapid t=/);
    expect(got[0].len).toBeGreaterThan(50);

    const { sendDueReminders } = await import("../src/services/reminders");
    const now = new Date("2026-12-09T22:10:00Z"); // quarta, 19:10 em São Paulo
    await req("PATCH", "/v1/me", { reminder: { enabled: true, time: "19:00", days: [3] }, timezone: "America/Sao_Paulo" });
    expect((await sendDueReminders(db, env, now)).sent).toBe(1);
    expect((await sendDueReminders(db, env, now)).sent).toBe(0); // uma vez por dia
    // outro dia, mas já praticou: não manda
    const next = new Date("2026-12-16T22:10:00Z");
    await db.insert(schema.xpTransactions).values({ id: "pr1", userId: U4, ts: new Date("2026-12-16T15:00:00Z"), amount: 20, type: "mindfulness", label: "x", src: "mind", ref: "m1", skills: [] });
    expect((await sendDueReminders(db, env, next)).sent).toBe(0);
    globalThis.fetch = realFetch;
  });
});
