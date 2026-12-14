/* API do DESENVOLVA (Hono). Independente de plataforma: roda em Cloudflare Workers (worker.ts)
   ou em Node (node.ts). Banco e verificação de token são injetados. */
import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { sql } from "drizzle-orm";
import { schema, type Db } from "./db";
import type { Verifier } from "./auth";
import { ensureProfile } from "./services/game";
import type { PushEnv } from "./services/push";
import { memoryLimiter, type Limiter } from "./services/limits";
import { logError, logRequest, reportError, type MonitorEnv } from "./services/monitor";
import { uid, type Kit, type Vars } from "./routes/kit";
import { publicRoutes } from "./routes/public";
import { meRoutes } from "./routes/me";
import { rpgRoutes } from "./routes/rpg";
import { practiceRoutes } from "./routes/practice";
import { pushRoutes } from "./routes/push";
import { adminRoutes } from "./routes/admin";
import { trailRoutes } from "./routes/trails";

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
/** Sinal interno para desfazer a transação de uma ação que terminou em erro. */
const ROLLBACK = new Error("rollback");

export function createApp(deps: AppDeps) {
  const app = new Hono<{ Variables: Vars }>();
  const memLimits = { writes: memoryLimiter(60, 60_000), ip: memoryLimiter(30, 60_000) };
  const limits = (c: Context) => deps.limits?.(c) ?? memLimits;
  const ip = (c: Context) => c.req.header("CF-Connecting-IP") || c.req.header("X-Forwarded-For")?.split(",")[0].trim() || "local";
  const kit: Kit = { deps, limits, ip };

  /* Observabilidade: tempo de cada pedido no cabeçalho Server-Timing (aparece no DevTools)
     e uma linha de log para os lentos e os que deram erro (logRequest). */
  app.use("*", async (c, next) => {
    const t0 = Date.now();
    await next();
    const ms = Date.now() - t0;
    c.header("Server-Timing", `app;dur=${ms}`);
    logRequest({ method: c.req.method, route: c.req.routePath, status: c.res.status, ms, ray: c.req.header("CF-Ray") });
  });

  app.use("*", async (c, next) => {
    const origins = (deps.env(c).WEB_ORIGIN || "http://localhost:3000").split(",").map(s => s.trim());
    return cors({ origin: o => (origins.includes(o) || origins.includes("*") ? o : origins[0]), allowHeaders: ["Authorization", "Content-Type", "X-Client-Time", "Idempotency-Key"], allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], maxAge: 600 })(c, next);
  });

  app.onError((err, c) => {
    if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
    const user = (c.var as Partial<Vars>).user;
    const p = reportError(deps.env(c), { source: "api", message: err.message, stack: err.stack, path: c.req.path, route: c.req.routePath, method: c.req.method, userId: user?.id, ray: c.req.header("CF-Ray") });
    if (deps.defer) deps.defer(c, p); else p.catch(() => {});
    return c.json({ error: "Algo deu errado do nosso lado. Já fomos avisados; tente de novo em instantes." }, 500);
  });

  app.get("/health", c => c.json({ ok: true }));
  /** Confere o banco também e diz quanto ele levou para responder. */
  app.get("/health/db", async c => {
    const { db, close } = deps.db(c);
    const t0 = Date.now();
    try {
      await db.execute(sql`select 1`);
      return c.json({ ok: true, dbMs: Date.now() - t0 });
    } catch (e) {
      logError({ source: "api", message: `health/db: ${e instanceof Error ? e.message : String(e)}`, route: "/health/db" });
      return c.json({ ok: false }, 503);
    } finally { if (close) { const p = close(); if (deps.defer) deps.defer(c, p); else await p; } }
  });

  // banco por requisição
  app.use("/v1/*", async (c, next) => {
    const { db, close } = deps.db(c);
    c.set("db", db);
    try { await next(); } finally { if (close) { const p = close(); if (deps.defer) deps.defer(c, p); else await p; } }
  });

  publicRoutes(app, kit);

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

  // limite de ações por usuário (proteção contra abuso e loops; uso normal fica muito abaixo)
  app.use("/v1/*", async (c, next) => {
    if (c.req.method === "GET" || c.req.method === "OPTIONS") return next();
    if (!(await limits(c).writes(`w:${uid(c)}`))) throw new HTTPException(429, { message: "Muitas ações em pouco tempo. Respire e tente de novo em um minuto." });
    return next();
  });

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

  meRoutes(app, kit);
  rpgRoutes(app, kit);
  practiceRoutes(app, kit);
  trailRoutes(app, kit);
  pushRoutes(app, kit);
  adminRoutes(app, kit);

  app.notFound(c => c.json({ error: "Rota não encontrada" }, 404));
  return app;
}
