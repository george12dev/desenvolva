/* Servidor local sem nenhuma conta externa: Postgres embutido (PGlite, salvo em .data/)
   e login de desenvolvimento. Use com o frontend sem variáveis do Supabase.
   NÃO use em produção. */
import { serve } from "@hono/node-server";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { mkdirSync } from "node:fs";
import { seedItems } from "@desenvolva/shared";
import { createApp } from "./app";
import * as schema from "./db/schema";
import type { Db } from "./db";

const DEV_USER = { id: "00000000-0000-4000-8000-000000000001", email: "dev@local" };
mkdirSync(".data", { recursive: true });
const pg = new PGlite(".data/pglite");
const db = drizzle(pg, { schema });
await migrate(db, { migrationsFolder: "./drizzle" });
await db.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object }))).onConflictDoNothing();

const app = createApp({
  db: () => ({ db: db as unknown as Db }),
  verify: async token => (token === "dev-token" ? DEV_USER : null),
  env: () => ({ WEB_ORIGIN: "http://localhost:3000", ADMIN_EMAILS: DEV_USER.email })
});
const port = Number(process.env.PORT || 8787);
serve({ fetch: app.fetch, port }, () => console.log(`API local (PGlite) em http://localhost:${port}`));
