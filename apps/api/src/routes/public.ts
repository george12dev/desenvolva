/* Rotas sem login: conteúdo, erros do navegador, contagem anônima de uso e contato. */
import { and, eq, gte, sql } from "drizzle-orm";
import { contactInput, CONTACT_TOPICS, usageInput } from "@desenvolva/shared";
import { schema } from "../db";
import { getContentVersioned } from "../services/game";
import { pushToUser } from "../services/push";
import { reportError } from "../services/monitor";
import { z } from "zod";
import { body, type Api, type Kit } from "./kit";

const clientErrorInput = z.object({
  message: z.string().max(1000), stack: z.string().max(4000).optional(), url: z.string().max(500).optional(),
  source: z.enum(["web", "admin"]).default("web")
});

export function publicRoutes(app: Api, { deps, limits, ip }: Kit) {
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
}
