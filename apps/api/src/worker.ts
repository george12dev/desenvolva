/* Entrada para Cloudflare Workers. */
import { createApp } from "./app";
import { supabaseVerifier } from "./auth";
import { createPgDb } from "./db/postgres";
import { sendDueReminders } from "./services/reminders";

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
  /** Opcional: binding do Hyperdrive, que acelera conexões ao Postgres. */
  HYPERDRIVE?: { connectionString: string };
}

let verifier: ReturnType<typeof supabaseVerifier> | null = null;

const app = createApp({
  db: c => {
    const env = c.env as Env;
    return createPgDb(env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL);
  },
  verify: token => { if (!verifier) throw new Error("verifier não inicializado"); return verifier(token); },
  env: c => c.env as Env,
  defer: (c, p) => c.executionCtx.waitUntil(p)
});

export default {
  fetch(req: Request, env: Env, ctx: ExecutionContext) {
    verifier ??= supabaseVerifier(env);
    return app.fetch(req, env, ctx);
  },
  /** Cron (wrangler.toml): envia os lembretes que estão no horário. */
  async scheduled(_ev: ScheduledController, env: Env, ctx: ExecutionContext) {
    const { db, close } = createPgDb(env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL);
    ctx.waitUntil(sendDueReminders(db, env).then(r => console.log("lembretes", r)).finally(close));
  }
};
