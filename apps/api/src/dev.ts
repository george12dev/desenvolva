/* Servidor local sem nenhuma conta externa, com login de desenvolvimento.
   Banco:
   - sem DATABASE_URL: Postgres embutido (PGlite, salvo em .data/), não precisa de nada instalado;
   - com DATABASE_URL: um Postgres de verdade, como o do docker compose (`pnpm dev:docker`).
   Em ambos os casos as migrações e o conteúdo inicial são aplicados ao subir.
   NÃO use em produção. */
import "dotenv/config";
import { serve } from "@hono/node-server";
import { seedItems } from "@desenvolva/shared";
import { createApp } from "./app";
import * as schema from "./db/schema";
import type { Db } from "./db";
import { sendDueReminders } from "./services/reminders";

const DEV_USER = { id: "00000000-0000-4000-8000-000000000001", email: "dev@local" };
const url = process.env.DATABASE_URL;

async function openDb(): Promise<{ db: Db; label: string }> {
  if (url) {
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    const { default: postgres } = await import("postgres");
    const sql = postgres(url, { max: 5, prepare: false, onnotice: () => {} });
    const db = drizzle(sql, { schema });
    await migrate(db, { migrationsFolder: "./drizzle" });
    return { db: db as unknown as Db, label: `Postgres em ${new URL(url).host}` };
  }
  const { mkdirSync } = await import("node:fs");
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  if (!process.env.PGLITE_DIR) mkdirSync(".data", { recursive: true });
  const db = drizzle(new PGlite(process.env.PGLITE_DIR || ".data/pglite"), { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });
  return { db: db as unknown as Db, label: process.env.PGLITE_DIR === "memory://" ? "PGlite em memória" : "PGlite" };
}

const { db, label } = await openDb();
await db.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object }))).onConflictDoNothing();

const app = createApp({
  db: () => ({ db }),
  verify: async token => (token === "dev-token" ? DEV_USER : null),
  env: () => ({ ...process.env, WEB_ORIGIN: "http://localhost:3000,http://localhost:3001", ADMIN_EMAILS: DEV_USER.email })
});
// lembretes: mesmo trabalho do cron do Workers, a cada minuto (só envia se houver chaves VAPID no .env)
setInterval(() => { sendDueReminders(db, process.env).catch(e => console.error("lembretes", e)); }, 60_000);
const port = Number(process.env.PORT || 8787);
serve({ fetch: app.fetch, port }, () => console.log(`API local (${label}) em http://localhost:${port}`));
