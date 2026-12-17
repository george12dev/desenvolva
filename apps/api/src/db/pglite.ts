import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { schema, type Db } from './client';

const migrationsFolder = fileURLToPath(new URL('./migrations', import.meta.url).href);

/** Banco local (testes e `pnpm dev`): Postgres em memória ou em pasta, com as migrations reais. */
export async function createPgliteDb(dataDir?: string): Promise<Db> {
  const client = new PGlite(dataDir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return db as unknown as Db;
}
