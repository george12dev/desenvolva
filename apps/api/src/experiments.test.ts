import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  CONSENT_VERSION,
  errorBodySchema,
  outcomeResponseSchema,
  todayResponseSchema,
} from '@desenvolva/core';
import { createApp } from './app';
import type { Db } from './db/client';
import { createPgliteDb } from './db/pglite';
import { usageCounts } from './db/schema';
import { createVerifier, signDevToken } from './infra/auth';

const SECRET = 'segredo-de-teste';
const ANA = '33333333-3333-4333-8333-333333333333';
const BETO = '44444444-4444-4444-8444-444444444444';
const SEM_ACEITE = '55555555-5555-4555-8555-555555555555';

let db: Db;
let app: ReturnType<typeof createApp>;

async function call(userId: string, method: string, path: string, body?: unknown) {
  const res = await app.request(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await signDevToken(SECRET, userId)}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as unknown };
}
const code = (json: unknown) => errorBodySchema.parse(json).error.code;

beforeAll(async () => {
  db = await createPgliteDb();
  const verifyToken = createVerifier({ devAuthSecret: SECRET, environment: 'test' });
  app = createApp({ webOrigin: 'https://exemplo.dev', deps: () => ({ db, verifyToken }) });
  for (const u of [ANA, BETO]) {
    await call(u, 'PUT', '/v1/me/consent', { version: CONSENT_VERSION });
    await call(u, 'PUT', '/v1/me/goals', { goals: ['conversar-facil'] });
    await call(u, 'POST', '/v1/me/onboarding');
  }
});

describe('Hoje', () => {
  it('sem nada combinado: sugestões do objetivo, nada pendente, zero vivido', async () => {
    const r = await call(ANA, 'GET', '/v1/today');
    const today = todayResponseSchema.parse(r.json);
    expect(today.pending).toBeNull();
    expect(today.focusGoal).toBe('conversar-facil');
    expect(today.suggestions.length).toBeGreaterThan(1);
    expect(today.livedCount).toBe(0);
  });
});

describe('ciclo de uma experiência', () => {
  const id = randomUUID();

  it('começar do catálogo grava título, pilar e nível do conteúdo', async () => {
    const r = await call(ANA, 'POST', '/v1/experiments', {
      id,
      source: 'catalogo',
      experienceKey: 'falar-uma-vez',
      prediction: 'vão me achar chato',
    });
    expect(r.status).toBe(201);
    const e = outcomeResponseSchema.parse(r.json).experiment;
    expect(e).toMatchObject({
      title: 'Falar uma vez na reunião',
      pillar: 'confianca',
      level: 'medio',
      status: 'planejada',
    });
  });

  it('repetir o mesmo id não duplica', async () => {
    const r = await call(ANA, 'POST', '/v1/experiments', {
      id,
      source: 'catalogo',
      experienceKey: 'falar-uma-vez',
    });
    expect(outcomeResponseSchema.parse(r.json).experiment.prediction).toBe('vão me achar chato');
  });

  it('o Hoje mostra o combinado e não o sugere de novo', async () => {
    const today = todayResponseSchema.parse((await call(ANA, 'GET', '/v1/today')).json);
    expect(today.pending?.id).toBe(id);
    expect(today.pendingHeadline).toBe('Combinado para hoje: falar uma vez na reunião.');
    expect(today.suggestions).not.toContain('falar-uma-vez');
  });

  it('outra pessoa não vê nem responde', async () => {
    expect((await call(BETO, 'GET', `/v1/experiments/${id}`)).status).toBe(404);
    expect((await call(BETO, 'PATCH', `/v1/experiments/${id}`, { status: 'fiz' })).status).toBe(
      404,
    );
    const r = await call(BETO, 'POST', '/v1/experiments', {
      id,
      source: 'catalogo',
      experienceKey: 'falar-uma-vez',
    });
    expect(r.status).toBe(404);
  });

  it('contar como foi: fiz, com texto opcional, e sugere um passo um pouco mais ousado', async () => {
    const r = await call(ANA, 'PATCH', `/v1/experiments/${id}`, {
      status: 'fiz',
      takeaway: 'ninguém achou nada',
      happened: '',
    });
    const out = outcomeResponseSchema.parse(r.json);
    expect(out.experiment).toMatchObject({
      status: 'fiz',
      takeaway: 'ninguém achou nada',
      happened: null,
    });
    expect(out.experiment.outcomeAt).not.toBeNull();
    expect(out.next).not.toBeNull();
    expect(out.next).not.toBe('falar-uma-vez');
  });

  it('o Hoje conta 1 vivido e limpa o combinado', async () => {
    const today = todayResponseSchema.parse((await call(ANA, 'GET', '/v1/today')).json);
    expect(today.pending).toBeNull();
    expect(today.livedCount).toBe(1);
  });

  it('"não rolou" não conta como vivido', async () => {
    const other = randomUUID();
    await call(ANA, 'POST', '/v1/experiments', {
      id: other,
      source: 'catalogo',
      experienceKey: 'pergunta-simples',
    });
    await call(ANA, 'PATCH', `/v1/experiments/${other}`, { status: 'nao-rolou' });
    const today = todayResponseSchema.parse((await call(ANA, 'GET', '/v1/today')).json);
    expect(today.livedCount).toBe(1);
  });
});

describe('experiência própria', () => {
  it('aceita título e pilar e não sugere próximo passo', async () => {
    const id = randomUUID();
    const r = await call(BETO, 'POST', '/v1/experiments', {
      id,
      source: 'propria',
      title: 'Ir à aula de dança',
      pillar: 'liberdade',
    });
    expect(outcomeResponseSchema.parse(r.json).experiment).toMatchObject({
      source: 'propria',
      experienceKey: null,
      level: null,
    });
    const out = outcomeResponseSchema.parse(
      (await call(BETO, 'PATCH', `/v1/experiments/${id}`, { status: 'fiz-parte' })).json,
    );
    expect(out.next).toBeNull();
  });
});

describe('validação', () => {
  it('experiência desconhecida, id inválido ou título vazio: 400 sem ecoar', async () => {
    const a = await call(ANA, 'POST', '/v1/experiments', {
      id: randomUUID(),
      source: 'catalogo',
      experienceKey: 'segredo-123',
    });
    expect(a.status).toBe(400);
    expect(JSON.stringify(a.json)).not.toContain('segredo-123');
    expect(
      (
        await call(ANA, 'POST', '/v1/experiments', {
          id: 'x',
          source: 'catalogo',
          experienceKey: 'falar-uma-vez',
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call(ANA, 'POST', '/v1/experiments', {
          id: randomUUID(),
          source: 'propria',
          title: '  ',
        })
      ).status,
    ).toBe(400);
    expect((await call(ANA, 'GET', '/v1/experiments/nao-e-uuid')).status).toBe(404);
  });

  it('sem aceite não grava', async () => {
    const r = await call(SEM_ACEITE, 'POST', '/v1/experiments', {
      id: randomUUID(),
      source: 'catalogo',
      experienceKey: 'falar-uma-vez',
    });
    expect(code(r.json)).toBe('consent_required');
  });
});

describe('métricas anônimas', () => {
  it('contam eventos por dia, sem id de pessoa', async () => {
    const rows = await db.select().from(usageCounts);
    const by = Object.fromEntries(rows.map((r) => [r.event, r.count]));
    expect(by['onboarding-fim']).toBe(2);
    expect(by['experiencia-escolhida']).toBe(3);
    expect(by['como-foi']).toBe(3);
    expect(Object.keys(rows[0]!)).toEqual(['day', 'event', 'count']);
  });
});
