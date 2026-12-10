/* Entrada para Cloudflare Workers. */
import { createApp } from "./app";
import { supabaseVerifier } from "./auth";
import { createPgDb } from "./db/postgres";

export interface Env {
  DATABASE_URL: string;
  SUPABASE_URL: string;
  SUPABASE_JWT_SECRET?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  WEB_ORIGIN?: string;
  ADMIN_EMAILS?: string;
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
  }
};
