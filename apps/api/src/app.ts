/* API do DESENVOLVA (Hono). Independente de plataforma: roda em Cloudflare Workers (worker.ts)
   ou em Node (node.ts). Banco e verificação de token são injetados. */
import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import type { ZodType } from "zod";
import {
  CONTENT_TYPES, bookInput, bookPatchInput, completeInput, contentSchemas, experimentFullInput, experimentPlanInput,
  experimentResultInput, checkinInput, fromLegacy, inventoryInput, journalInput, legacyExport, mindInput, noteInput, prefsInput,
  questInput, readingLogInput, dayKey, consentInput, CONSENT_VERSION, contactInput, CONTACT_TOPICS, usageInput, pushSubInput, pushUnsubInput, classInput, charInfo, CLASS_BY_ID, SKILL_BY_ID, skillTree, MONSTER_BY_ID, thoughtInput, cardInput, ITEM_BY_ID, EQUIP_SLOTS, equipInput, socketInput, bossInput, bossStepInput, MENTOR_BY_ID, mentorsFor, type ContentType
} from "@desenvolva/shared";
import { schema, type Db } from "./db";
import type { AuthUser, Verifier } from "./auth";
import { deleteUserData, ensureProfile, finalize, getContent, getContentVersioned, invalidateContent, loadState, newId, ownRow, runAction, type ActionCtx } from "./services/game";
import { pushToUser, vapidKeys, type PushEnv } from "./services/push";
import { restToday } from "./services/reminders";
import { memoryLimiter, type Limiter } from "./services/limits";
import { reportError, type MonitorEnv } from "./services/monitor";
import { z } from "zod";

export interface AppDeps {
  /** Banco para esta requisição (e função para fechar a conexão, se houver). */
  db: (c: Context) => { db: Db; close?: () => Promise<void> };
  verify: Verifier;
  env: (c: Context) => { WEB_ORIGIN?: string; ADMIN_EMAILS?: string; SUPABASE_URL?: string; SUPABASE_SERVICE_ROLE_KEY?: string } & PushEnv & MonitorEnv;
  /** Limites de pedidos (padrão: em memória). writes: ações por usuário; ip: rotas sem login. */
  limits?: (c: Context) => { writes: Limiter; ip: Limiter };
  /** Registra trabalho em segundo plano (Workers: executionCtx.waitUntil). */
  defer?: (c: Context, p: Promise<unknown>) => void;
}
type Vars = { db: Db; user: AuthUser };
/** Sinal interno para desfazer a transação de uma ação que terminou em erro. */
const ROLLBACK = new Error("rollback");

async function body<T>(c: Context, s: ZodType<T>): Promise<T> {
  let raw: unknown;
  try { raw = await c.req.json(); } catch { throw new HTTPException(400, { message: "JSON inválido" }); }
  const r = s.safeParse(raw);
  if (!r.success) throw new HTTPException(422, { message: r.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; ") });
  return r.data;
}

const clientErrorInput = z.object({
  message: z.string().max(1000), stack: z.string().max(4000).optional(), url: z.string().max(500).optional(),
  source: z.enum(["web", "admin"]).default("web")
});

export function createApp(deps: AppDeps) {
  const app = new Hono<{ Variables: Vars }>();
  const memLimits = { writes: memoryLimiter(60, 60_000), ip: memoryLimiter(30, 60_000) };
  const limits = (c: Context) => deps.limits?.(c) ?? memLimits;
  const ip = (c: Context) => c.req.header("CF-Connecting-IP") || c.req.header("X-Forwarded-For")?.split(",")[0].trim() || "local";

  app.use("*", async (c, next) => {
    const origins = (deps.env(c).WEB_ORIGIN || "http://localhost:3000").split(",").map(s => s.trim());
    return cors({ origin: o => (origins.includes(o) || origins.includes("*") ? o : origins[0]), allowHeaders: ["Authorization", "Content-Type", "X-Client-Time", "Idempotency-Key"], allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], maxAge: 600 })(c, next);
  });

  app.onError((err, c) => {
    if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
    const user = (c.var as Partial<Vars>).user;
    const p = reportError(deps.env(c), { source: "api", message: err.message, stack: err.stack, path: c.req.path, method: c.req.method, userId: user?.id });
    if (deps.defer) deps.defer(c, p); else p.catch(() => {});
    return c.json({ error: "Algo deu errado do nosso lado. Já fomos avisados; tente de novo em instantes." }, 500);
  });

  app.get("/health", c => c.json({ ok: true }));

  // banco por requisição
  app.use("/v1/*", async (c, next) => {
    const { db, close } = deps.db(c);
    c.set("db", db);
    try { await next(); } finally { if (close) { const p = close(); if (deps.defer) deps.defer(c, p); else await p; } }
  });

  app.get("/v1/content", async c => {
    const { value, version } = await getContentVersioned(c.var.db);
    const etag = `"c-${version}"`;
    c.header("ETag", etag); c.header("Cache-Control", "no-cache");
    if (c.req.header("If-None-Match") === etag) return c.body(null, 304);
    return c.json(value);
  });

  // erros do navegador (app e admin): sem login, com limite por IP
  app.post("/v1/client-errors", async c => {
    if (!(await limits(c).ip(`err:${ip(c)}`))) return c.json({ ok: false }, 429);
    const r = await body(c, clientErrorInput);
    const p = reportError(deps.env(c), { ...r, ua: c.req.header("User-Agent")?.slice(0, 200) });
    if (deps.defer) deps.defer(c, p); else await p;
    return c.json({ ok: true });
  });

  /* Contagem anônima de uso: só (dia, evento, quantidade). Sem login e sem guardar quem mandou:
     nem id de pessoa, nem de aparelho, nem IP. Eventos fora da lista (USAGE_EVENTS) são recusados. */
  app.post("/v1/usage", async c => {
    if (!(await limits(c).ip(`use:${ip(c)}`))) return c.json({ ok: false }, 429);
    const { events } = await body(c, usageInput);
    const day = new Date().toISOString().slice(0, 10);
    const n = new Map<string, number>();
    for (const e of events) n.set(e, (n.get(e) ?? 0) + 1);
    await c.var.db.insert(schema.usageCounts).values([...n].map(([event, count]) => ({ day, event, count })))
      .onConflictDoUpdate({ target: [schema.usageCounts.day, schema.usageCounts.event], set: { count: sql`${schema.usageCounts.count} + excluded.count` } });
    return c.json({ ok: true });
  });

  /* "Falar com o responsável" (LGPD): funciona com ou sem login, para quem já excluiu a conta também.
     A mensagem fica no banco e aparece no admin; quem administra recebe um aviso no celular, se tiver ligado. */
  app.post("/v1/contact", async c => {
    if (!(await limits(c).ip(`contact:${ip(c)}`))) return c.json({ error: "Muitas mensagens seguidas. Tente de novo em um minuto." }, 429);
    const r = await body(c, contactInput);
    if (r.website) return c.json({ ok: true }); // robô: finge que deu certo
    const token = (c.req.header("Authorization") || "").replace(/^Bearer\s+/i, "");
    const user = token ? await deps.verify(token) : null;
    const db = c.var.db;
    // trava contra enxurrada: até 5 por pessoa e 100 no total por dia
    const since = new Date(Date.now() - 864e5);
    const [{ all }] = await db.select({ all: sql<number>`count(*)::int` }).from(schema.contactMessages).where(gte(schema.contactMessages.createdAt, since));
    const [{ mine }] = user ? await db.select({ mine: sql<number>`count(*)::int` }).from(schema.contactMessages).where(and(eq(schema.contactMessages.userId, user.id), gte(schema.contactMessages.createdAt, since))) : [{ mine: 0 }];
    if (all >= 100 || mine >= 5) return c.json({ error: "Recebemos muitas mensagens hoje. Tente de novo amanhã, por favor." }, 429);
    await db.insert(schema.contactMessages).values({ userId: user?.id ?? null, topic: r.topic, message: r.message, replyTo: r.replyTo || user?.email || null });
    const admins = await db.select({ id: schema.profiles.id }).from(schema.profiles).where(eq(schema.profiles.isAdmin, true));
    const p = Promise.all(admins.map(a => pushToUser(db, deps.env(c), a.id, { title: "Nova mensagem no DESENVOLVA", body: CONTACT_TOPICS[r.topic], url: "/", tag: "contato" }).catch(() => 0)));
    if (deps.defer) deps.defer(c, p); else await p;
    return c.json({ ok: true });
  });

  // autenticação
  app.use("/v1/*", async (c, next) => {
    if (["/v1/content", "/v1/client-errors", "/v1/usage", "/v1/contact"].includes(c.req.path)) return next();
    const token = (c.req.header("Authorization") || "").replace(/^Bearer\s+/i, "");
    const user = token ? await deps.verify(token) : null;
    if (!user) throw new HTTPException(401, { message: "Sessão inválida. Entre novamente." });
    c.set("user", user);
    const admins = (deps.env(c).ADMIN_EMAILS || "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
    await ensureProfile(c.var.db, user, admins);
    return next();
  });

  const uid = (c: Context<{ Variables: Vars }>) => c.var.user.id;
  const isAdmin = async (c: Context<{ Variables: Vars }>) => {
    const [p] = await c.var.db.select({ isAdmin: schema.profiles.isAdmin }).from(schema.profiles).where(eq(schema.profiles.id, uid(c)));
    return !!p?.isAdmin;
  };

  // limite de ações por usuário (proteção contra abuso e loops; uso normal fica muito abaixo)
  app.use("/v1/*", async (c, next) => {
    if (c.req.method === "GET" || c.req.method === "OPTIONS") return next();
    if (!(await limits(c).writes(`w:${uid(c)}`))) throw new HTTPException(429, { message: "Muitas ações em pouco tempo. Respire e tente de novo em um minuto." });
    return next();
  });

  /* Fila offline: o app reenvia ações feitas sem internet com a hora original (X-Client-Time)
     e uma chave única (Idempotency-Key). A hora vale se for dos últimos 7 dias; a chave evita duplicar. */
  const clientNow = (c: Context): Date | null => {
    const t = Number(c.req.header("X-Client-Time"));
    const now = Date.now();
    return Number.isFinite(t) && t > now - 7 * 864e5 && t <= now + 60_000 ? new Date(Math.min(t, now)) : null;
  };
  /* Ações (tudo que não é GET) rodam numa transação: ou tudo que a ação grava fica salvo
     (XP, conquistas, nível, itens), ou nada fica. Erro ou resposta de erro desfaz tudo.
     A chave da fila offline é gravada primeiro, dentro da mesma transação: um reenvio
     simultâneo espera esta terminar e então vê a chave (não duplica); se esta falhar, a chave some junto. */
  app.use("/v1/*", async (c, next) => {
    if (c.req.method === "GET" || c.req.method === "OPTIONS" || c.req.method === "HEAD") return next();
    const raw = c.req.header("Idempotency-Key");
    const key = raw && raw.length <= 100 ? `${uid(c)}:${raw}` : null;
    const outer = c.var.db;
    let duplicate = false;
    try {
      await outer.transaction(async tx => {
        c.set("db", tx as unknown as Db);
        if (key) {
          const ins = await tx.insert(schema.appliedRequests).values({ key, userId: uid(c) }).onConflictDoNothing().returning({ key: schema.appliedRequests.key });
          if (!ins.length) { duplicate = true; return; }
        }
        await next();
        if (c.error || !c.res.ok) throw ROLLBACK;
      });
    } catch (e) {
      if (e !== ROLLBACK) throw e;
    } finally {
      c.set("db", outer);
    }
    if (duplicate) return c.json({ xp: 0, achievements: [], levelUp: null, duplicate: true });
  });

  /* ---------- estado e perfil ---------- */
  app.get("/v1/state", async c => c.json(await loadState(c.var.db, uid(c))));

  app.patch("/v1/me", async c => {
    const p = await body(c, prefsInput);
    // valores de XP só mudam pelo admin: mudar o próprio XP tiraria o sentido do número
    if (p.xpConfig && !(await isAdmin(c))) delete p.xpConfig;
    if (Object.keys(p).length) await c.var.db.update(schema.profiles).set(p).where(eq(schema.profiles.id, uid(c)));
    return c.json({ ok: true });
  });

  /** Aceite do uso de dados sensíveis (LGPD). Guarda quando e qual versão do texto foi aceita. */
  app.post("/v1/me/consent", async c => {
    const { version } = await body(c, consentInput);
    const at = new Date();
    await c.var.db.update(schema.profiles).set({ consentAt: at, consentVersion: version }).where(eq(schema.profiles.id, uid(c)));
    return c.json({ ok: true, consentAt: at.getTime(), consentVersion: CONSENT_VERSION });
  });

  app.post("/v1/me/reroll", async c => {
    const st = await loadState(c.var.db, uid(c));
    const day = dayKey(Date.now(), st.profile.timezone);
    const n = st.profile.reroll.day === day ? st.profile.reroll.n + 1 : 1;
    await c.var.db.update(schema.profiles).set({ reroll: { day, n } }).where(eq(schema.profiles.id, uid(c)));
    return c.json({ ok: true });
  });

  app.get("/v1/export", async c => {
    c.header("Content-Disposition", `attachment; filename="desenvolva-${new Date().toISOString().slice(0, 10)}.json"`);
    return c.json({ format: "desenvolva-v2", exportedAt: Date.now(), state: await loadState(c.var.db, uid(c)) });
  });

  app.delete("/v1/me", async c => {
    const id = uid(c);
    await deleteUserData(c.var.db, id);
    const env = deps.env(c);
    let authDeleted = false;
    if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
      const r = await fetch(`${env.SUPABASE_URL.replace(/\/$/, "")}/auth/v1/admin/users/${id}`, { method: "DELETE", headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
      authDeleted = r.ok;
    }
    return c.json({ ok: true, authDeleted });
  });

  /** Importa o JSON exportado pelo app v1. Itens com o mesmo id são ignorados (pode repetir sem duplicar). */
  app.post("/v1/import", async c => {
    const raw = await body(c, legacyExport);
    const p = fromLegacy(raw);
    const db = c.var.db, userId = uid(c), S = schema, d = (t: number) => new Date(t);
    const ins = async <T>(table: Parameters<Db["insert"]>[0], rows: T[]) => { if (rows.length) await db.insert(table).values(rows as never).onConflictDoNothing(); };
    const content = await getContent(db);
    await loadState(db, userId); // garante livros do catálogo
    const prefs = Object.fromEntries(Object.entries({ name: p.prefs.name, priorities: p.prefs.priorities, frequency: p.prefs.frequency, difficulty: p.prefs.difficulty, xpConfig: p.prefs.xpConfig, favorites: p.prefs.favorites }).filter(([, v]) => v !== undefined));
    const okPrefs = prefsInput.safeParse(prefs);
    if (okPrefs.success && Object.keys(okPrefs.data).length) await db.update(S.profiles).set({ ...okPrefs.data, onboarded: true }).where(eq(S.profiles.id, userId));
    await ins(S.xpTransactions, p.xp.map(t => ({ ...t, userId, ts: d(t.ts) })));
    await ins(S.completions, p.completions.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.quests, p.quests.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.experiments, p.experiments.map(({ doneTs, ...x }) => ({ ...x, userId, ts: d(x.ts), doneAt: doneTs ? d(doneTs) : null })));
    await ins(S.mindfulness, p.mindfulness.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.journal, p.journal.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.inventory, p.inventory.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.reads, Object.entries(p.reads).map(([contentId, ts]) => ({ userId, contentId, ts: d(ts) })));
    // livros: atualiza progresso dos livros do catálogo; livros próprios são criados
    const current = await db.select().from(S.books).where(eq(S.books.userId, userId));
    const idMap: Record<string, string> = {};
    for (const b of p.books) {
      const match = b.catalogId ? current.find(x => x.catalogId === b.catalogId) : null;
      if (match) { idMap[b.id] = match.id; if (b.current > match.current) await db.update(S.books).set({ current: b.current, total: b.total }).where(eq(S.books.id, match.id)); }
      else { idMap[b.id] = `${userId.slice(0, 8)}-${b.id}`; await ins(S.books, [{ ...b, id: idMap[b.id], userId }]); }
    }
    await ins(S.readingLogs, p.readingLogs.map(x => ({ ...x, bookId: idMap[x.bookId] ?? x.bookId, userId, ts: d(x.ts) })));
    await ins(S.readingNotes, p.readingNotes.map(x => ({ ...x, bookId: idMap[x.bookId] ?? x.bookId, userId, ts: d(x.ts) })));
    const { state: _after, ...res } = await finalize(db, userId, content);
    return c.json({ ok: true, imported: { xp: p.xp.length, experiments: p.experiments.length, journal: p.journal.length }, ...res });
  });

  /* ---------- personagem (RPG) ---------- */
  /** Avança de classe: Aprendiz → primeira classe (nível 10), primeira → segunda (nível 40).
      O XP de classe recomeça, mas nada do que foi aprendido se perde. */
  app.post("/v1/rpg/class", async c => {
    const { classId } = await body(c, classInput);
    const st = await loadState(c.var.db, uid(c));
    const info = charInfo(st);
    const target = CLASS_BY_ID[classId];
    if (!target || target.parent !== info.cls.id) throw new HTTPException(422, { message: "Esta classe não está disponível a partir da sua." });
    if (info.needsBoss && info.job.n >= 40) throw new HTTPException(409, { message: "Vença um chefe (uma situação real sua) para liberar a segunda classe." });
    if (!info.canAdvance) throw new HTTPException(409, { message: `Continue praticando: a próxima classe abre no nível de classe ${info.cls.tier === 0 ? 10 : 40}.` });
    const now = new Date();
    await c.var.db.update(schema.characters).set({
      classId: target.id, classXpBase: info.total, classAt: now,
      ...(info.cls.tier === 1 ? { firstClassId: info.cls.id, firstClassLevel: info.job.n } : {})
    }).where(eq(schema.characters.userId, uid(c)));
    return c.json({ ok: true, classId: target.id });
  });
  /** Reescolha única da primeira classe, nos primeiros 7 dias. O XP de classe é mantido. */
  app.post("/v1/rpg/class/repick", async c => {
    const { classId } = await body(c, classInput);
    const info = charInfo(await loadState(c.var.db, uid(c)));
    const target = CLASS_BY_ID[classId];
    if (!info.canRepick) throw new HTTPException(409, { message: "A reescolha só vale uma vez, nos primeiros 7 dias da primeira classe." });
    if (!target || target.tier !== 1 || target.id === info.cls.id) throw new HTTPException(422, { message: "Escolha outra primeira classe." });
    await c.var.db.update(schema.characters).set({ classId: target.id, repickUsed: true }).where(eq(schema.characters.userId, uid(c)));
    return c.json({ ok: true, classId: target.id });
  });

  /** Desbloqueia ou aprofunda uma habilidade com 1 ponto. Aprofundar pede uso real da técnica. */
  app.post("/v1/rpg/skills/:id", async c => {
    const id = c.req.param("id");
    if (!SKILL_BY_ID[id]) throw new HTTPException(404, { message: "Habilidade não encontrada" });
    const st = await loadState(c.var.db, uid(c));
    const info = charInfo(st);
    const v = skillTree(st, st.rpg.skills, info.pointsFree).find(x => x.skill.id === id)!;
    if (v.tier >= 3) throw new HTTPException(409, { message: "Esta habilidade já está no máximo." });
    if (!info.pointsFree) throw new HTTPException(409, { message: "Sem pontos livres agora. Cada nível de classe dá mais um." });
    if (!v.canBuy) throw new HTTPException(409, { message: "Pratique esta técnica mais algumas vezes para aprofundar." });
    await c.var.db.insert(schema.skillsLearned).values({ userId: uid(c), skillId: id, tier: v.tier + 1 })
      .onConflictDoUpdate({ target: [schema.skillsLearned.userId, schema.skillsLearned.skillId], set: { tier: v.tier + 1, ts: new Date() } });
    return c.json({ ok: true, tier: v.tier + 1 });
  });

  /** Registrar pensamento: nomear o monstro e responder. A primeira vitória sobre cada monstro dá a carta. */
  app.post("/v1/rpg/thoughts", async c => {
    const t = await body(c, thoughtInput);
    const m = MONSTER_BY_ID[t.monsterId];
    if (!m) throw new HTTPException(404, { message: "Monstro não encontrado" });
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      const capped = x.capped("thought");
      await x.db.insert(schema.thoughtRecords).values({ ...t, id, userId: x.userId, ts: x.now });
      if (!x.state.rpg.cards[m.id]) await x.db.insert(schema.cards).values({ userId: x.userId, monsterId: m.id, thoughtId: id }).onConflictDoNothing();
      if (!capped) await x.grant("reflexao", `Pensamento nomeado: ${m.name}`, "thought", id, ["autonomia", "mindful"]);
      return id;
    }));
  });
  app.delete("/v1/rpg/thoughts/:id", async c => {
    const id = c.req.param("id"), u = uid(c), db = c.var.db;
    const [rec] = await db.select().from(schema.thoughtRecords).where(ownRow(schema.thoughtRecords, id, u));
    if (!rec) return c.json({ ok: true });
    await db.delete(schema.thoughtRecords).where(ownRow(schema.thoughtRecords, id, u));
    // a carta passa para a resposta mais recente que sobrou (ou some, se não sobrou nenhuma)
    const [card] = await db.select().from(schema.cards).where(and(eq(schema.cards.userId, u), eq(schema.cards.monsterId, rec.monsterId)));
    if (card?.thoughtId === id) {
      const rest = (await db.select().from(schema.thoughtRecords).where(and(eq(schema.thoughtRecords.userId, u), eq(schema.thoughtRecords.monsterId, rec.monsterId)))).sort((a, b) => b.ts.getTime() - a.ts.getTime());
      if (rest[0]) await db.update(schema.cards).set({ thoughtId: rest[0].id }).where(and(eq(schema.cards.userId, u), eq(schema.cards.monsterId, rec.monsterId)));
      else await db.delete(schema.cards).where(and(eq(schema.cards.userId, u), eq(schema.cards.monsterId, rec.monsterId)));
    }
    return c.json({ ok: true });
  });
  /** Escolhe qual resposta fica na carta do monstro. */
  app.put("/v1/rpg/cards/:monsterId", async c => {
    const { thoughtId } = await body(c, cardInput);
    const monsterId = c.req.param("monsterId"), u = uid(c);
    const [rec] = await c.var.db.select().from(schema.thoughtRecords).where(ownRow(schema.thoughtRecords, thoughtId, u));
    if (!rec || rec.monsterId !== monsterId) throw new HTTPException(404, { message: "Registro não encontrado para este monstro" });
    await c.var.db.insert(schema.cards).values({ userId: u, monsterId, thoughtId })
      .onConflictDoUpdate({ target: [schema.cards.userId, schema.cards.monsterId], set: { thoughtId } });
    return c.json({ ok: true });
  });

  /** Equipa (ou tira) um item num espaço. O item precisa ter sido ganho e combinar com o espaço. */
  app.put("/v1/rpg/equipment", async c => {
    const { slot, itemId } = await body(c, equipInput);
    const u = uid(c), db = c.var.db;
    if (!itemId) {
      await db.delete(schema.equipment).where(and(eq(schema.equipment.userId, u), eq(schema.equipment.slot, slot)));
      return c.json({ ok: true });
    }
    const st = await loadState(db, u);
    const item = ITEM_BY_ID[itemId];
    if (!item || !st.rpg.items[itemId]) throw new HTTPException(404, { message: "Você ainda não tem este item." });
    if (EQUIP_SLOTS.find(s => s.id === slot)!.slot !== item.slot) throw new HTTPException(422, { message: "Este item não vai neste espaço." });
    // o mesmo item não fica em dois espaços ao mesmo tempo
    await db.delete(schema.equipment).where(and(eq(schema.equipment.userId, u), eq(schema.equipment.itemId, itemId)));
    await db.insert(schema.equipment).values({ userId: u, slot, itemId })
      .onConflictDoUpdate({ target: [schema.equipment.userId, schema.equipment.slot], set: { itemId } });
    return c.json({ ok: true });
  });
  /** Encaixa (ou tira) uma carta num item. Cada carta fica em um encaixe por vez. */
  app.put("/v1/rpg/sockets", async c => {
    const { itemId, index, monsterId } = await body(c, socketInput);
    const u = uid(c), db = c.var.db;
    const st = await loadState(db, u);
    const item = ITEM_BY_ID[itemId];
    if (!item || !st.rpg.items[itemId]) throw new HTTPException(404, { message: "Você ainda não tem este item." });
    if (index >= item.sockets) throw new HTTPException(422, { message: "Este item não tem esse encaixe." });
    const where = and(eq(schema.sockets.userId, u), eq(schema.sockets.itemId, itemId), eq(schema.sockets.idx, index));
    if (!monsterId) { await db.delete(schema.sockets).where(where); return c.json({ ok: true }); }
    if (!st.rpg.cards[monsterId]) throw new HTTPException(404, { message: "Você ainda não tem esta carta." });
    await db.delete(schema.sockets).where(and(eq(schema.sockets.userId, u), eq(schema.sockets.monsterId, monsterId)));
    await db.insert(schema.sockets).values({ userId: u, itemId, idx: index, monsterId })
      .onConflictDoUpdate({ target: [schema.sockets.userId, schema.sockets.itemId, schema.sockets.idx], set: { monsterId } });
    return c.json({ ok: true });
  });

  /** Escolhe um chefe: uma situação real sua, com uma escada de 3 a 5 degraus. */
  app.post("/v1/rpg/bosses", async c => {
    const b = await body(c, bossInput);
    const id = newId();
    await c.var.db.insert(schema.bosses).values({ id, userId: uid(c), ts: new Date(), region: b.region, title: b.title, steps: b.steps.map(text => ({ text, doneTs: null, experimentId: null })) });
    return c.json({ ok: true, id });
  });
  /** Enfrenta um degrau: tentar e registrar vira um experimento concluído. A vida do chefe cai um degrau.
      Dá para enfrentar o mesmo degrau de novo, quando quiser. */
  app.post("/v1/rpg/bosses/:id/steps/:i", async c => {
    const r = await body(c, bossStepInput);
    const id = c.req.param("id"), i = Number(c.req.param("i"));
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const b = x.state.rpg.bosses.find(b => b.id === id);
      if (!b) throw new HTTPException(404, { message: "Chefe não encontrado" });
      const step = Number.isInteger(i) ? b.steps[i] : undefined;
      if (!step) throw new HTTPException(404, { message: "Degrau não encontrado" });
      const expId = newId();
      await x.db.insert(schema.experiments).values({
        id: expId, userId: x.userId, ts: x.now, status: "concluido", doneAt: x.now, situation: step.text.slice(0, 200),
        prediction: r.prediction, useBelief: false, tryBehavior: step.text.slice(0, 300), plan: `Degrau do chefe: ${b.title}`.slice(0, 2000),
        facts: r.facts, learning: r.learning, safetyDropped: r.safetyDropped
      });
      await x.grant("reflexao", "Experimento planejado", "exp", expId, ["autonomia", "confianca"]);
      await finishExp(x, expId, step.text, r);
      const steps = b.steps.map((s, k) => k === i ? { ...s, doneTs: s.doneTs ?? x.now.getTime(), experimentId: expId } : s);
      const defeated = b.defeatedTs ? new Date(b.defeatedTs) : steps.every(s => s.doneTs) ? x.now : null;
      await x.db.update(schema.bosses).set({ steps, defeatedAt: defeated }).where(ownRow(schema.bosses, id, x.userId));
      return expId;
    }));
  });
  /** Desiste de um chefe. Itens e experimentos ganhos ficam. */
  app.delete("/v1/rpg/bosses/:id", async c => {
    await c.var.db.delete(schema.bosses).where(ownRow(schema.bosses, c.req.param("id"), uid(c)));
    return c.json({ ok: true });
  });
  /** Aceita a cadeia de missões de um mentor (sem prazo; conta a partir de agora). */
  app.post("/v1/rpg/quests/:mentorId", async c => {
    const m = MENTOR_BY_ID[c.req.param("mentorId")];
    if (!m) throw new HTTPException(404, { message: "Mentor não encontrado" });
    if (m.kind === "classe" && mentorsFor(charInfo(await loadState(c.var.db, uid(c))).cls).master?.id !== m.id)
      throw new HTTPException(403, { message: "Este mestre treina outra classe." });
    await c.var.db.insert(schema.questProgress).values({ userId: uid(c), mentorId: m.id, startedAt: new Date() }).onConflictDoNothing();
    return c.json({ ok: true });
  });

  /* ---------- missões ---------- */
  app.post("/v1/activities/:id/complete", async c => {
    const input = await body(c, completeInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const a = x.content.activities.find(a => a.id === c.req.param("id"));
      if (!a) throw new HTTPException(404, { message: "Atividade não encontrada" });
      await x.grant(a.type, a.name, "act", a.id, a.skills);
      if (input.note) await x.grant("aprendizado", "Aprendizado: " + a.name, "act", a.id, a.skills);
      if (input.safety && a.safety) await x.grant("seguranca", "Menos escudo: " + a.name, "act", a.id, ["atencao", ...a.skills.filter(s => s !== "atencao")]);
      const id = newId();
      await x.db.insert(schema.completions).values({ id, userId: x.userId, ts: x.now, activityId: a.id, note: input.note, safety: input.safety && !!a.safety, repeat: input.repeat });
      await x.db.delete(schema.quests).where(and(eq(schema.quests.userId, x.userId), eq(schema.quests.activityId, a.id)));
      return id;
    }));
  });

  app.put("/v1/quests/:id", async c => {
    const { status } = await body(c, questInput);
    const activityId = c.req.param("id");
    await c.var.db.insert(schema.quests).values({ userId: uid(c), activityId, status, ts: new Date() })
      .onConflictDoUpdate({ target: [schema.quests.userId, schema.quests.activityId], set: { status, ts: new Date() } });
    return c.json({ ok: true });
  });
  app.delete("/v1/quests/:id", async c => {
    await c.var.db.delete(schema.quests).where(and(eq(schema.quests.userId, uid(c)), eq(schema.quests.activityId, c.req.param("id"))));
    return c.json({ ok: true });
  });

  /* ---------- laboratório ---------- */
  const finishExp = async (x: ActionCtx, id: string, situation: string, r: { learning: string; safetyDropped: boolean }) => {
    await x.grant("experimento", "Experimento: " + situation, "exp", id, ["confianca", "coragem", "autonomia"]);
    if (r.learning) await x.grant("aprendizado", "Aprendizado do experimento", "exp", id, ["autonomia", "mindful"]);
    if (r.safetyDropped) await x.grant("seguranca", "Comportamento de segurança reduzido", "exp", id, ["atencao", "coragem"]);
  };

  app.post("/v1/experiments", async c => {
    const e = await body(c, experimentPlanInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      await x.db.insert(schema.experiments).values({ ...e, beliefBefore: e.useBelief ? e.beliefBefore : null, id, userId: x.userId, ts: x.now, status: "planejado" });
      await x.grant("reflexao", "Experimento planejado", "exp", id, ["autonomia", "confianca"]);
      return id;
    }));
  });

  /** Pergunta da quinzena. Nunca rende XP. Responder de novo no mesmo dia corrige a resposta, sem duplicar. */
  app.post("/v1/checkins", async c => {
    const { score } = await body(c, checkinInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const recent = x.state.checkins.filter(k => x.now.getTime() - k.ts < 864e5).sort((a, b) => b.ts - a.ts)[0];
      if (recent) {
        await x.db.update(schema.checkins).set({ score }).where(and(eq(schema.checkins.userId, x.userId), eq(schema.checkins.id, recent.id)));
        return recent.id;
      }
      const id = newId();
      await x.db.insert(schema.checkins).values({ id, userId: x.userId, ts: x.now, score });
      return id;
    }));
  });

  /** Planeja e conclui de uma vez (fluxo "já fiz, registrar agora"). */
  app.post("/v1/experiments/complete", async c => {
    const e = await body(c, experimentFullInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      await x.db.insert(schema.experiments).values({ ...e, beliefBefore: e.useBelief ? e.beliefBefore : null, beliefAfter: e.useBelief ? e.beliefAfter : null, id, userId: x.userId, ts: x.now, status: "concluido", doneAt: x.now });
      await x.grant("reflexao", "Experimento planejado", "exp", id, ["autonomia", "confianca"]);
      await finishExp(x, id, e.situation, e);
      return id;
    }));
  });

  app.post("/v1/experiments/:id/result", async c => {
    const r = await body(c, experimentResultInput);
    const id = c.req.param("id");
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const e = x.state.experiments.find(e => e.id === id);
      if (!e) throw new HTTPException(404, { message: "Experimento não encontrado" });
      if (e.status === "concluido") throw new HTTPException(409, { message: "Este experimento já foi concluído" });
      await x.db.update(schema.experiments).set({ ...r, beliefAfter: e.useBelief ? r.beliefAfter : null, status: "concluido", doneAt: x.now }).where(ownRow(schema.experiments, id, x.userId));
      await finishExp(x, id, e.situation, r);
      return id;
    }));
  });

  app.delete("/v1/experiments/:id", async c => {
    await c.var.db.delete(schema.experiments).where(ownRow(schema.experiments, c.req.param("id"), uid(c)));
    return c.json({ ok: true });
  });

  /* ---------- mindfulness, diário, inventário, leituras ---------- */
  app.post("/v1/mindfulness", async c => {
    const m = await body(c, mindInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const p = x.content.practices.find(p => p.id === m.practiceId);
      if (!p) throw new HTTPException(404, { message: "Prática não encontrada" });
      const id = newId();
      await x.db.insert(schema.mindfulness).values({ ...m, secs: Math.max(30, m.secs), id, userId: x.userId, ts: x.now });
      await x.grant("mindfulness", `${p.name} · ${Math.max(1, Math.round(m.secs / 60))} min`, "mind", p.id, p.skills);
      return id;
    }));
  });

  app.post("/v1/journal", async c => {
    const j = await body(c, journalInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      const capped = x.capped("journal");
      await x.db.insert(schema.journal).values({ ...j, kind: j.prompt ? "reflexao" : "diario", id, userId: x.userId, ts: x.now });
      // a nota de autoestima/confiança nunca influencia o XP
      if (!capped) await x.grant("reflexao", j.prompt ? "Reflexão: " + j.prompt : "Registro no diário", "journal", id, ["estima", "confianca"]);
      return id;
    }));
  });

  app.post("/v1/inventory", async c => {
    const i = await body(c, inventoryInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      const capped = x.capped("inv");
      await x.db.insert(schema.inventory).values({ ...i, id, userId: x.userId, ts: x.now });
      if (!capped) await x.grant("reflexao", "Inventário de Valor", "inv", id, ["estima"]);
      return id;
    }));
  });
  app.delete("/v1/inventory/:id", async c => {
    await c.var.db.delete(schema.inventory).where(ownRow(schema.inventory, c.req.param("id"), uid(c)));
    return c.json({ ok: true });
  });

  app.post("/v1/reads/:id", async c => {
    const id = c.req.param("id");
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      if (x.state.reads[id]) return;
      const l = x.content.lessons.find(l => l.id === id), s = x.content.stoic.find(s => s.id === id);
      if (!l && !s) throw new HTTPException(404, { message: "Conteúdo não encontrado" });
      await x.db.insert(schema.reads).values({ userId: x.userId, contentId: id, ts: x.now }).onConflictDoNothing();
      await x.grant("leitura", l ? l.title : `${s!.author}: ${s!.concept}`, "read", id, (l ?? s)!.skills);
    }));
  });

  /* ---------- livros ---------- */
  app.post("/v1/books", async c => {
    const b = await body(c, bookInput);
    const id = newId();
    await c.var.db.insert(schema.books).values({ ...b, id, userId: uid(c), current: 0 });
    return c.json({ ok: true, id });
  });
  app.patch("/v1/books/:id", async c => {
    const b = await body(c, bookPatchInput);
    if (Object.keys(b).length) await c.var.db.update(schema.books).set(b).where(ownRow(schema.books, c.req.param("id"), uid(c)));
    return c.json({ ok: true });
  });
  app.delete("/v1/books/:id", async c => {
    const id = c.req.param("id"), u = uid(c);
    await c.var.db.delete(schema.books).where(ownRow(schema.books, id, u));
    return c.json({ ok: true });
  });
  app.post("/v1/books/:id/logs", async c => {
    const r = await body(c, readingLogInput);
    const bookId = c.req.param("id");
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const b = x.state.books.find(b => b.id === bookId);
      if (!b) throw new HTTPException(404, { message: "Livro não encontrado" });
      const total = r.total ?? b.total;
      const to = Math.min(total, r.to);
      const capped = x.capped("book");
      await x.db.update(schema.books).set({ current: to, total }).where(ownRow(schema.books, bookId, x.userId));
      const id = newId();
      await x.db.insert(schema.readingLogs).values({ id, userId: x.userId, bookId, ts: x.now, from: b.current, to });
      const cat = x.content.books.find(cb => cb.id === b.catalogId);
      if (!capped) await x.grant("leitura", "Leitura: " + b.title, "book", bookId, cat?.skills ?? ["autonomia"]);
      return id;
    }));
  });
  app.post("/v1/books/:id/notes", async c => {
    const n = await body(c, noteInput);
    const bookId = c.req.param("id");
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      if (!x.state.books.some(b => b.id === bookId)) throw new HTTPException(404, { message: "Livro não encontrado" });
      const id = newId();
      const capped = x.capped("note");
      await x.db.insert(schema.readingNotes).values({ ...n, id, userId: x.userId, bookId, ts: x.now });
      if (!capped) await x.grant("reflexao", n.kind === "reflexao" ? "Reflexão sobre leitura" : "Anotação de leitura", "note", bookId, ["autonomia", "estima"]);
      return id;
    }));
  });

  /* ---------- notificações (lembretes) ---------- */
  app.get("/v1/push/key", async c => c.json({ key: (await vapidKeys(c.var.db, deps.env(c)))?.publicKey ?? null }));
  // "parar por hoje" no Início: sem mais lembretes neste dia
  app.post("/v1/reminder/rest", async c => { await restToday(c.var.db, uid(c)); return c.json({ ok: true }); });
  app.put("/v1/push", async c => {
    const s = await body(c, pushSubInput);
    await c.var.db.insert(schema.pushSubscriptions).values({ endpoint: s.endpoint, userId: uid(c), p256dh: s.keys.p256dh, auth: s.keys.auth })
      .onConflictDoUpdate({ target: schema.pushSubscriptions.endpoint, set: { userId: uid(c), p256dh: s.keys.p256dh, auth: s.keys.auth } });
    return c.json({ ok: true });
  });
  app.delete("/v1/push", async c => {
    const s = await body(c, pushUnsubInput);
    await c.var.db.delete(schema.pushSubscriptions).where(and(eq(schema.pushSubscriptions.endpoint, s.endpoint), eq(schema.pushSubscriptions.userId, uid(c))));
    return c.json({ ok: true });
  });
  app.post("/v1/push/test", async c => {
    const n = await pushToUser(c.var.db, deps.env(c), uid(c), { title: "Meta de hoje", body: "Assim vai chegar o seu lembrete. Ele só aparece se ainda faltar algo da meta.", url: "/", tag: "lembrete" });
    if (!n) throw new HTTPException(409, { message: "Nenhum aparelho recebeu. Ative as notificações neste aparelho e tente de novo." });
    return c.json({ ok: true, sent: n });
  });

  /* ---------- administração de conteúdo ---------- */
  const admin = async (c: Context<{ Variables: Vars }>) => {
    if (!(await isAdmin(c))) throw new HTTPException(403, { message: "Apenas administradores" });
  };

  /* mensagens do "Falar com o responsável" e contagem de uso */
  app.get("/v1/admin/messages", async c => {
    await admin(c);
    const rows = await c.var.db.select().from(schema.contactMessages).orderBy(desc(schema.contactMessages.createdAt)).limit(200);
    return c.json(rows.map(r => ({ ...r, createdAt: r.createdAt.getTime(), handledAt: r.handledAt?.getTime() ?? null })));
  });
  app.patch("/v1/admin/messages/:id", async c => {
    await admin(c);
    const raw = (await c.req.json().catch(() => null)) as { handled?: boolean } | null;
    if (typeof raw?.handled !== "boolean") throw new HTTPException(422, { message: "Informe handled" });
    const id = c.req.param("id");
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HTTPException(404, { message: "Mensagem não encontrada" });
    await c.var.db.update(schema.contactMessages).set({ handledAt: raw.handled ? new Date() : null }).where(eq(schema.contactMessages.id, id));
    return c.json({ ok: true });
  });
  app.get("/v1/admin/usage", async c => {
    await admin(c);
    const days = Math.min(120, Math.max(1, Number(c.req.query("days")) || 28));
    const from = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);
    const rows = await c.var.db.select().from(schema.usageCounts).where(gte(schema.usageCounts.day, from));
    const [{ open }] = await c.var.db.select({ open: sql<number>`count(*)::int` }).from(schema.contactMessages).where(sql`${schema.contactMessages.handledAt} is null`);
    return c.json({ from, days, rows, openMessages: open });
  });
  const ctype = (c: Context) => {
    const t = c.req.param("type") as ContentType;
    if (!CONTENT_TYPES.includes(t)) throw new HTTPException(404, { message: "Tipo desconhecido" });
    return t;
  };

  app.get("/v1/admin/content", async c => {
    await admin(c);
    return c.json(await c.var.db.select().from(schema.contentItems));
  });
  app.put("/v1/admin/content/:type/:id", async c => {
    await admin(c);
    const type = ctype(c);
    const raw = (await c.req.json().catch(() => null)) as { data?: unknown; sort?: number; active?: boolean } | null;
    if (!raw) throw new HTTPException(400, { message: "JSON inválido" });
    const parsed = (contentSchemas[type] as ZodType<{ id: string }>).safeParse(raw.data);
    if (!parsed.success) throw new HTTPException(422, { message: parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; ") });
    const oldId = c.req.param("id");
    const db = c.var.db;
    const row = { type, id: parsed.data.id, data: parsed.data, sort: Number(raw.sort ?? 0), active: raw.active ?? true, updatedAt: new Date() };
    if (oldId !== parsed.data.id) await db.delete(schema.contentItems).where(and(eq(schema.contentItems.type, type), eq(schema.contentItems.id, oldId)));
    await db.insert(schema.contentItems).values(row).onConflictDoUpdate({ target: [schema.contentItems.type, schema.contentItems.id], set: { data: row.data, sort: row.sort, active: row.active, updatedAt: row.updatedAt } });
    invalidateContent();
    return c.json({ ok: true });
  });
  app.delete("/v1/admin/content/:type/:id", async c => {
    await admin(c);
    await c.var.db.delete(schema.contentItems).where(and(eq(schema.contentItems.type, ctype(c)), eq(schema.contentItems.id, c.req.param("id"))));
    invalidateContent();
    return c.json({ ok: true });
  });
  app.post("/v1/admin/content/reorder", async c => {
    await admin(c);
    const raw = (await c.req.json().catch(() => null)) as { type?: string; ids?: string[] } | null;
    if (!raw?.type || !Array.isArray(raw.ids) || !CONTENT_TYPES.includes(raw.type as ContentType)) throw new HTTPException(422, { message: "Informe type e ids" });
    const rows = await c.var.db.select().from(schema.contentItems).where(and(eq(schema.contentItems.type, raw.type), inArray(schema.contentItems.id, raw.ids)));
    for (const r of rows) await c.var.db.update(schema.contentItems).set({ sort: raw.ids.indexOf(r.id), updatedAt: new Date() }).where(and(eq(schema.contentItems.type, r.type), eq(schema.contentItems.id, r.id)));
    invalidateContent();
    return c.json({ ok: true });
  });

  app.notFound(c => c.json({ error: "Rota não encontrada" }, 404));
  return app;
}
