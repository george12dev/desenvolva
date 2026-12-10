/* Popula content_items com o conteúdo inicial. Não sobrescreve itens já editados,
   a menos que rode com --force. */
import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { seedItems } from "@desenvolva/shared";
import { contentItems } from "../src/db/schema";

const url = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;
if (!url) throw new Error("Defina DATABASE_URL_DIRECT ou DATABASE_URL");
const force = process.argv.includes("--force");
const sql = postgres(url, { max: 1, prepare: false });
const db = drizzle(sql);
const rows = seedItems().map(r => ({ ...r, data: r.data as object }));
for (const r of rows) {
  const q = db.insert(contentItems).values(r);
  await (force ? q.onConflictDoUpdate({ target: [contentItems.type, contentItems.id], set: { data: r.data, sort: r.sort, active: true, updatedAt: new Date() } }) : q.onConflictDoNothing());
}
await sql.end();
console.log(`${rows.length} itens de conteúdo ${force ? "gravados" : "garantidos"}.`);
