// Servidor local: Postgres em pasta (PGlite) e login de teste. Nada de contas externas.
import { randomUUID } from 'node:crypto';
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createApp } from './app';
import { createPgliteDb } from './db/pglite';
import { createVerifier, signDevToken } from './infra/auth';

const secret = process.env.DEV_AUTH_SECRET ?? 'segredo-local-de-desenvolvimento';
const dataDir = process.env.PGLITE_DIR ?? '.data/pglite';
const webOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:3000';
const db = await createPgliteDb(dataDir === 'memory' ? undefined : dataDir);
const verifyToken = createVerifier({ devAuthSecret: secret, environment: 'development' });
const app = createApp({ webOrigin, deps: () => ({ db, verifyToken }) });

// Só existe aqui (nunca no Worker): cada "Entrar (modo local)" cria uma pessoa de teste nova.
const local = new Hono();
local.use('/dev/*', cors({ origin: webOrigin, allowMethods: ['POST'] }));
local.post('/dev/login', async (c) => {
  const userId = randomUUID();
  return c.json({ token: await signDevToken(secret, userId), userId });
});
local.route('/', app);

const port = Number(process.env.PORT ?? 8787);
serve({ fetch: local.fetch, port }, async () => {
  const token = await signDevToken(secret, '00000000-0000-4000-8000-000000000001');
  console.warn(`API local em http://localhost:${port} (banco: ${dataDir})`);
  console.warn(`Token de teste: ${token}`);
});
