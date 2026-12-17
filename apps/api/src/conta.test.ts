import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { CONSENT_VERSION } from '@desenvolva/core';
import { createApp } from './app';
import type { Db } from './db/client';
import { createPgliteDb } from './db/pglite';
import { experiments, milestones } from './db/schema';
import { createVerifier, signDevToken } from './infra/auth';

const SECRET = 'segredo-de-teste';
const ANA = '88888888-8888-4888-8888-888888888888';
const BETO = '99999999-9999-4999-8999-999999999999';
let db: Db;
let app: ReturnType<typeof createApp>;
const deletedLogins: string[] = [];

async function call(userId: string, method: string, path: string, body?: unknown) {
  const res = await app.request(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await signDevToken(SECRET, userId)}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return res;
}

beforeAll(async () => {
  db = await createPgliteDb();
  const verifyToken = createVerifier({ devAuthSecret: SECRET, environment: 'test' });
  app = createApp({
    webOrigin: 'https://exemplo.dev',
    deps: () => ({
      db,
      verifyToken,
      deleteAuthUser: async (id) => {
        deletedLogins.push(id);
      },
    }),
  });
  for (const u of [ANA, BETO]) {
    await call(u, 'PUT', '/v1/me/consent', { version: CONSENT_VERSION });
    await call(u, 'PUT', '/v1/me/goals', { goals: ['gostar-de-mim'] });
    await call(u, 'POST', '/v1/me/onboarding');
    await call(u, 'POST', '/v1/experiments', {
      id: randomUUID(),
      source: 'registro-livre',
      title: `Algo que ${u === ANA ? 'Ana' : 'Beto'} viveu`,
    });
  }
});

describe('exportar', () => {
  it('baixa só os próprios dados, sem o id de login, como arquivo', async () => {
    const res = await call(ANA, 'GET', '/v1/me/export');
    expect(res.headers.get('content-disposition')).toContain('attachment');
    const data = (await res.json()) as { experiments: { title: string }[]; goals: unknown[] };
    expect(data.experiments.map((e) => e.title)).toEqual(['Algo que Ana viveu']);
    expect(data.goals).toHaveLength(1);
    expect(JSON.stringify(data)).not.toContain(ANA);
  });
});

describe('apagar conta', () => {
  it('pede confirmação explícita', async () => {
    expect((await call(ANA, 'DELETE', '/v1/me', {})).status).toBe(400);
    expect((await call(ANA, 'DELETE', '/v1/me')).status).toBe(400);
  });

  it('apaga login, perfil, objetivos, registros e marcos; não toca em outra pessoa', async () => {
    expect((await call(ANA, 'DELETE', '/v1/me', { confirm: 'apagar' })).status).toBe(204);
    expect(deletedLogins).toEqual([ANA]);
    const me = (await (await call(ANA, 'GET', '/v1/me')).json()) as {
      profile: unknown;
      goals: unknown[];
    };
    expect(me).toMatchObject({ profile: null, goals: [], needsConsent: true });
    const rows = await db.select().from(experiments);
    expect(rows.map((r) => r.userId)).toEqual([BETO]);
    const ms = await db.select().from(milestones);
    expect(ms.every((m) => m.userId === BETO)).toBe(true);
  });
});
