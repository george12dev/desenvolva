/* Entrada para Cloudflare Workers. */
import { createApp } from "./app";
import { supabaseVerifier } from "./auth";
import { createPgDb } from "./db/postgres";
import { sendDueReminders } from "./services/reminders";
import { reportError } from "./services/monitor";
import { bindingLimiter, memoryLimiter, type RateLimitBinding } from "./services/limits";

export interface Env {
  DATABASE_URL: string;
  SUPABASE_URL: string;
  SUPABASE_JWT_SECRET?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  WEB_ORIGIN?: string;
  ADMIN_EMAILS?: string;
  /** Opcional: chaves VAPID para lembretes (gere com `npx @pushforge/builder vapid`). */
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_JWK?: string;
  VAPID_CONTACT?: string;
  /** Opcional: Sentry para erros (DSN do projeto). Sem ele, os erros ficam no Workers Logs. */
  SENTRY_DSN?: string;
  SENTRY_ENVIRONMENT?: string;
  /** Opcional: bindings de Rate Limiting (wrangler.toml). Sem eles, limite em memória por isolate. */
  RATE_WRITES?: RateLimitBinding;
  RATE_IP?: RateLimitBinding;
  /** Opcional: binding do Hyperdrive, que acelera conexões ao Postgres. */
  HYPERDRIVE?: { connectionString: string };
}

let verifier: ReturnType<typeof supabaseVerifier> | null = null;
const memWrites = memoryLimiter(60, 60_000), memIp = memoryLimiter(30, 60_000);

const app = createApp({
  db: c => {
    const env = c.env as Env;
    return createPgDb(env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL);
  },
  verify: token => { if (!verifier) throw new Error("verifier não inicializado"); return verifier(token); },
  env: c => c.env as Env,
  limits: c => {
    const env = c.env as Env;
    return { writes: env.RATE_WRITES ? bindingLimiter(env.RATE_WRITES) : memWrites, ip: env.RATE_IP ? bindingLimiter(env.RATE_IP) : memIp };
  },
  defer: (c, p) => c.executionCtx.waitUntil(p)
});

export default {
  fetch(req: Request, env: Env, ctx: ExecutionContext) {
    verifier ??= supabaseVerifier(env);
    return app.fetch(req, env, ctx);
  },
  /** Cron (wrangler.toml): envia os lembretes que estão no horário. */
  async scheduled(_ev: ScheduledController, env: Env, ctx: ExecutionContext) {
    // algumas conexões para os lotes em paralelo dos lembretes
    const { db, close } = createPgDb(env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL, { max: 4 });
    ctx.waitUntil(sendDueReminders(db, env)
      .then(async r => {
        console.log(JSON.stringify({ level: "info", msg: "lembretes", ...r }));
        if (r.failed) await reportError(env, { source: "cron", message: `lembretes: ${r.failed} de ${r.due} falharam` });
      })
      .catch(e => reportError(env, { source: "cron", message: `lembretes: ${e instanceof Error ? e.message : String(e)}`, stack: e instanceof Error ? e.stack : undefined }))
      .finally(close));
  }
};
