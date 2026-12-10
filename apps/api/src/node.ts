/* Entrada para Node (desenvolvimento local alternativo, Render, Fly.io, VPS…). */
import "dotenv/config";
import { serve } from "@hono/node-server";
import { createApp } from "./app";
import { supabaseVerifier } from "./auth";
import { createPgDb } from "./db/postgres";
import { sendDueReminders } from "./services/reminders";

const env = process.env as Record<string, string | undefined>;
if (!env.DATABASE_URL) throw new Error("Defina DATABASE_URL no .env");
const { db } = createPgDb(env.DATABASE_URL, { max: 5 });
const app = createApp({ db: () => ({ db }), verify: supabaseVerifier(env), env: () => env });
const port = Number(env.PORT || 8787);
serve({ fetch: app.fetch, port }, () => console.log(`API em http://localhost:${port}`));
// lembretes a cada 5 minutos (no Workers isso é um cron)
setInterval(() => { sendDueReminders(db, env).catch(e => console.error("lembretes", e)); }, 5 * 60_000);
