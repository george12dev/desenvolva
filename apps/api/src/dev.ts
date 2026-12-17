// Servidor local: Postgres em pasta (PGlite) e login de teste. Nada de contas externas.
import { serve } from '@hono/node-server';
import { createApp } from './app';
import { createPgliteDb } from './db/pglite';
import { createVerifier, signDevToken } from './infra/auth';

const secret = process.env.DEV_AUTH_SECRET ?? 'segredo-local-de-desenvolvimento';
const dataDir = process.env.PGLITE_DIR ?? '.data/pglite';
const db = await createPgliteDb(dataDir === 'memory' ? undefined : dataDir);
const verifyToken = createVerifier({ devAuthSecret: secret, environment: 'development' });
const app = createApp({
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
  deps: () => ({ db, verifyToken }),
});

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: app.fetch, port }, async () => {
  const token = await signDevToken(secret, '00000000-0000-4000-8000-000000000001');
  console.warn(`API local em http://localhost:${port} (banco: ${dataDir})`);
  console.warn(`Token de teste: ${token}`);
});
