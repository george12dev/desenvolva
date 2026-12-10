import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import type { Db } from "./index";

/** Conexão via postgres-js. prepare:false é necessário no pooler do Supabase (modo transação). */
export function createPgDb(url: string, opts: { max?: number } = {}) {
  const sql = postgres(url, { prepare: false, max: opts.max ?? 1, idle_timeout: 20 });
  return { db: drizzle(sql, { schema }) as unknown as Db, close: () => sql.end({ timeout: 5 }) };
}
