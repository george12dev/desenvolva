import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { schema, type Db } from './client';

/** Conexão de produção (via Cloudflare Hyperdrive). Uma por requisição no Workers. */
export function createPostgresDb(connectionString: string): Db {
  const client = postgres(connectionString, { max: 5, fetch_types: false, prepare: false });
  return drizzle(client, { schema }) as unknown as Db;
}
