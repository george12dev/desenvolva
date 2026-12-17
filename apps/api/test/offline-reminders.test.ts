/* Fila offline (hora do aparelho e chave única), lembretes e inscrições de notificação. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { seedItems, type UserState } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";
import { dueSlots, isDue, localClock, markSent, pickReminder, reminderText, sentSlots } from "../src/services/reminders";
import { resetVapidCache } from "../src/services/push";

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

describe("pilares escolhidos (docs/specs/pilares-escolhidos.md)", () => {
  it("começa sem escolha, salva 1 a 3 pilares e recusa vazio ou id estranho", async () => {
    expect((await state()).profile.pillars ?? null).toBeNull();
    expect((await call("PATCH", "/v1/me", { pillars: ["liberdade", "consigo"] })).status).toBe(200);
    expect((await state()).profile.pillars).toEqual(["liberdade", "consigo"]);
    expect((await call("PATCH", "/v1/me", { pillars: [] })).status).toBe(422);
    expect((await call("PATCH", "/v1/me", { pillars: ["outro"] })).status).toBe(422);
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
  it("inscreve e remove aparelho; sem aparelho o teste avisa", async () => {
    const sub = { endpoint: "https://push.example.com/abc", keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" } };
    expect((await call("PUT", "/v1/push", sub)).status).toBe(200);
    expect((await call("DELETE", "/v1/push", { endpoint: sub.endpoint })).status).toBe(200);
    expect((await call("POST", "/v1/push/test")).status).toBe(409);
  });
  it("sem chaves no ambiente, gera um par VAPID uma vez e guarda no banco", async () => {
    resetVapidCache();
    const a = (await call("GET", "/v1/push/key")).json.key as string;
    expect(a).toMatch(/^B[A-Za-z0-9_-]{86}$/); // ponto P-256 não comprimido, 65 bytes
    resetVapidCache();
    expect((await call("GET", "/v1/push/key")).json.key).toBe(a); // mesma chave depois de reiniciar
    expect((await db.select().from(schema.appKeys))).toHaveLength(1);
  });
  it("até dois horários por dia, cada um uma vez", () => {
    const now = new Date("2026-12-09T22:10:00Z"); // quarta, 19:10 em São Paulo
    const r = { enabled: true, time: "09:00", time2: "19:00", days: [3] };
    expect(dueSlots(r, "America/Sao_Paulo", now, "")).toEqual([2]);
    expect(dueSlots(r, "America/Sao_Paulo", now, "2026-12-09:2")).toEqual([]);
    expect(dueSlots(r, "America/Sao_Paulo", now, "2026-12-09:1")).toEqual([2]);
    expect(dueSlots(r, "America/Sao_Paulo", now, "2026-12-09")).toEqual([2]); // formato antigo = só o 1
    expect(dueSlots(r, "America/Sao_Paulo", now, "2026-12-09:12")).toEqual([]); // parou por hoje
    expect(dueSlots({ ...r, time2: "" }, "America/Sao_Paulo", now, "")).toEqual([]);
    expect([...sentSlots("2026-12-08:12", "2026-12-09")]).toEqual([]);
    expect(markSent("2026-12-09", [2, 1, 2])).toBe("2026-12-09:12");
  });
  it("texto diz o que falta da meta, e some quando a meta está feita", () => {
    const items = [
      { kind: "mission" as const, id: "a", title: "Cumprimentar alguém", done: false },
      { kind: "mind" as const, id: "m", title: "Respiração 4-6", done: false },
      { kind: "idea" as const, id: "i", title: "Holofote", done: false }
    ];
    const t0 = reminderText(items, 0)!;
    expect(t0.title).toBe("Meta de hoje");
    expect(t0.body).toContain("Cumprimentar alguém");
    const t1 = reminderText(items.map((x, i) => ({ ...x, done: i === 0 })), 0)!;
    expect(t1.title).toBe("Meta de hoje: 1 de 3");
    expect(t1.body).toContain("Respiração 4-6");
    expect(reminderText(items.map(x => ({ ...x, done: true })), 0)).toBeNull();
    for (let s = 0; s < 6; s++) for (const t of [reminderText(items, s)!, t1]) expect(`${t.title} ${t.body}`).not.toMatch(/precisa|deve|esqueceu|atrasad|perdeu|!/i);
  });
  it("meta feita: no último horário pergunta uma qualidade, se ainda não tem nada no Inventário hoje", () => {
    const now = new Date(Date.UTC(2026, 11, 9, 23)); // 20h em São Paulo
    const open = [{ kind: "mission" as const, id: "a", title: "Cumprimentar alguém", done: false }];
    const done = open.map(x => ({ ...x, done: true }));
    const s = (inv: { ts: number }[]) => ({ profile: { timezone: "America/Sao_Paulo" }, inventory: inv.map((x, i) => ({ id: String(i), category: "qualidades", text: "x", ...x })) }) as never;
    const one = { time2: "" }, two = { time2: "20:00" };
    expect(pickReminder(open, s([]), [1], one, now, 0)!.title).toBe("Meta de hoje"); // meta aberta: nada muda
    expect(pickReminder(done, s([]), [1], one, now, 0)!.title).toBe("Uma qualidade sua");
    expect(pickReminder(done, s([]), [1], two, now, 0)).toBeNull(); // não é o último horário
    expect(pickReminder(done, s([]), [2], two, now, 0)!.title).toBe("Uma qualidade sua");
    expect(pickReminder(done, s([{ ts: now.getTime() - 3600e3 }]), [1], one, now, 0)).toBeNull(); // já respondeu hoje
    expect(pickReminder(done, s([{ ts: now.getTime() - 864e5 }]), [1], one, now, 0)!.title).toBe("Uma qualidade sua");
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
    expect((await sendDueReminders(db, env, now)).sent).toBe(0); // uma vez por horário
    // "parar por hoje": nenhum lembrete mais no dia
    const day2 = new Date("2026-12-16T22:10:00Z");
    await db.update(schema.profiles).set({ reminderSent: "" }).where(eq(schema.profiles.id, U4));
    const { restToday } = await import("../src/services/reminders");
    await restToday(db, U4, day2);
    expect((await sendDueReminders(db, env, day2)).sent).toBe(0);
    // meta de hoje toda feita
    const day3 = new Date("2026-12-23T22:10:00Z");
    const { dayPlan } = await import("@desenvolva/shared");
    const { getContent, loadState } = await import("../src/services/game");
    const plan = dayPlan(await loadState(db, U4), await getContent(db), day3.getTime());
    const at = new Date("2026-12-23T15:00:00Z");
    for (const it of plan) {
      if (it.kind === "mission" && it.step?.kind === "activity") await db.insert(schema.completions).values({ id: "c-" + it.id, userId: U4, ts: at, activityId: it.id, note: "", safety: false, repeat: false });
      if (it.kind === "mind" || it.step?.kind === "mind") await db.insert(schema.mindfulness).values({ id: "m-" + it.id, userId: U4, ts: at, practiceId: it.id, plannedSecs: 60, secs: 60, note: "" });
      if (it.kind === "idea") await db.insert(schema.reads).values({ userId: U4, contentId: it.id, ts: at });
    }
    const after = dayPlan(await loadState(db, U4), await getContent(db), day3.getTime());
    expect(after.every(i => i.done)).toBe(true);
    // meta feita, nada no Inventário hoje: no último horário chega "Uma qualidade sua"
    expect((await sendDueReminders(db, env, day3)).sent).toBe(1);
    // com a qualidade respondida também: não manda
    await db.insert(schema.inventory).values({ id: "inv-q", userId: U4, ts: at, category: "qualidades", text: "Paciência" });
    await db.update(schema.profiles).set({ reminderSent: "" }).where(eq(schema.profiles.id, U4));
    expect((await sendDueReminders(db, env, day3)).sent).toBe(0);
    // várias pessoas no mesmo horário: lotes em paralelo (aqui de 2) atendem todas, uma vez só
    const many = Array.from({ length: 5 }, (_, i) => `55555555-5555-4555-8555-00000000000${i}`);
    for (const id of many) {
      await db.insert(schema.profiles).values({ id, email: null, timezone: "America/Sao_Paulo", reminder: { enabled: true, time: "19:00", days: [3] } });
      await db.insert(schema.pushSubscriptions).values({ userId: id, endpoint: `https://push.test/many/${id}`, p256dh, auth });
    }
    got.length = 0;
    const day4 = new Date("2026-12-30T22:10:00Z");
    const run = await sendDueReminders(db, env, day4, 2);
    expect(run).toMatchObject({ due: 6, sent: 6, failed: 0 }); // as 5 novas + U4
    expect(got).toHaveLength(6);
    expect((await sendDueReminders(db, env, day4, 2)).due).toBe(0);
    globalThis.fetch = realFetch;
  });
});
