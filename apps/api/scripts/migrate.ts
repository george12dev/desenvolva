/* Aplica as migrações SQL de ./drizzle no banco de DATABASE_URL (use a conexão direta, porta 5432). */
import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;
if (!url) throw new Error("Defina DATABASE_URL_DIRECT ou DATABASE_URL");
const sql = postgres(url, { max: 1, prepare: false });
await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
await sql.end();
console.log("Migrações aplicadas.");
