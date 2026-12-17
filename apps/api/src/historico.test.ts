import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  CONSENT_VERSION,
  experimentSchema,
  historyPageSchema,
  outcomeResponseSchema,
  progressResponseSchema,
} from '@desenvolva/core';
import { createApp } from './app';
import { createPgliteDb } from './db/pglite';
import { createVerifier, signDevToken } from './infra/auth';

const SECRET = 'segredo-de-teste';
const ANA = '66666666-6666-4666-8666-666666666666';
const BETO = '77777777-7777-4777-8777-777777777777';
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
  return { status: res.status, json: res.status === 204 ? null : ((await res.json()) as unknown) };
}

beforeAll(async () => {
  const db = await createPgliteDb();
  const verifyToken = createVerifier({ devAuthSecret: SECRET, environment: 'test' });
  app = createApp({ webOrigin: 'https://exemplo.dev', deps: () => ({ db, verifyToken }) });
  for (const u of [ANA, BETO]) {
    await call(u, 'PUT', '/v1/me/consent', { version: CONSENT_VERSION });
    await call(u, 'PUT', '/v1/me/goals', { goals: ['gostar-de-mim'] });
    await call(u, 'POST', '/v1/me/onboarding');
  }
});

describe('registro livre e marcos', () => {
  it('registrar algo vivido já entra como "fiz" e dá o primeiro marco', async () => {
    const r = await call(ANA, 'POST', '/v1/experiments', {
      id: randomUUID(),
      source: 'registro-livre',
      title: 'Puxei conversa no churrasco',
      pillar: 'confianca',
      takeaway: 'Foi mais leve do que eu imaginava',
    });
    expect(r.status).toBe(201);
    const out = outcomeResponseSchema.parse(r.json);
    expect(out.experiment).toMatchObject({ status: 'fiz', source: 'registro-livre' });
    expect(out.milestones.map((m) => m.key)).toEqual(['primeira-experiencia']);
  });

  it('marco avisa uma vez só; primeira vez de uma do catálogo vira marco', async () => {
    const id = randomUUID();
    await call(ANA, 'POST', '/v1/experiments', {
      id,
      source: 'catalogo',
      experienceKey: 'dizer-nao',
    });
    const out = outcomeResponseSchema.parse(
      (await call(ANA, 'PATCH', `/v1/experiments/${id}`, { status: 'fiz-parte' })).json,
    );
    expect(out.milestones.map((m) => m.label)).toEqual([
      'Primeira vez: dizer não a um pedido pequeno',
    ]);
    const again = outcomeResponseSchema.parse(
      (await call(ANA, 'PATCH', `/v1/experiments/${id}`, { status: 'fiz' })).json,
    );
    expect(again.milestones).toEqual([]);
  });

  it('registro livre sem título: 400', async () => {
    const r = await call(ANA, 'POST', '/v1/experiments', {
      id: randomUUID(),
      source: 'registro-livre',
      title: '',
    });
    expect(r.status).toBe(400);
  });
});

describe('histórico', () => {
  it('lista o mais recente primeiro, só da própria pessoa', async () => {
    const page = historyPageSchema.parse((await call(ANA, 'GET', '/v1/experiments')).json);
    expect(page.items.map((i) => i.title)).toEqual([
      'Dizer não a um pedido pequeno',
      'Puxei conversa no churrasco',
    ]);
    expect(page.nextCursor).toBeNull();
    const beto = historyPageSchema.parse((await call(BETO, 'GET', '/v1/experiments')).json);
    expect(beto.items).toEqual([]);
  });

  it('busca nos textos, sem diferenciar maiúsculas', async () => {
    const page = historyPageSchema.parse(
      (await call(ANA, 'GET', `/v1/experiments?busca=${encodeURIComponent('MAIS LEVE')}`)).json,
    );
    expect(page.items.map((i) => i.title)).toEqual(['Puxei conversa no churrasco']);
    const none = historyPageSchema.parse(
      (await call(ANA, 'GET', '/v1/experiments?busca=%25')).json,
    );
    expect(none.items).toEqual([]);
  });

  it('pagina de 20 em 20', async () => {
    for (let i = 0; i < 21; i++) {
      await call(BETO, 'POST', '/v1/experiments', {
        id: randomUUID(),
        source: 'registro-livre',
        title: `Registro ${i}`,
      });
    }
    const first = historyPageSchema.parse((await call(BETO, 'GET', '/v1/experiments')).json);
    expect(first.items).toHaveLength(20);
    expect(first.nextCursor).not.toBeNull();
    const second = historyPageSchema.parse(
      (await call(BETO, 'GET', `/v1/experiments?antes=${encodeURIComponent(first.nextCursor!)}`))
        .json,
    );
    expect(second.items).toHaveLength(1);
    expect(second.nextCursor).toBeNull();
  });

  it('apagar um registro: só o próprio, e some do histórico', async () => {
    const page = historyPageSchema.parse((await call(ANA, 'GET', '/v1/experiments')).json);
    const target = experimentSchema.parse(page.items[1]);
    expect((await call(BETO, 'DELETE', `/v1/experiments/${target.id}`)).status).toBe(404);
    expect((await call(ANA, 'DELETE', `/v1/experiments/${target.id}`)).status).toBe(204);
    expect((await call(ANA, 'GET', `/v1/experiments/${target.id}`)).status).toBe(404);
  });
});

describe('Você', () => {
  it('conta por pilar, marcos e aprendizados, sem números de ansiedade', async () => {
    const p = progressResponseSchema.parse((await call(BETO, 'GET', '/v1/progress')).json);
    expect(p.livedCount).toBe(21);
    expect(p.milestones.map((m) => m.key)).toEqual(
      expect.arrayContaining(['primeira-experiencia', 'vividas-5', 'vividas-10']),
    );
    const ana = progressResponseSchema.parse((await call(ANA, 'GET', '/v1/progress')).json);
    expect(ana.byPillar).toEqual({ liberdade: 0, confianca: 0, relacao: 1 });
    expect(ana.takeaways).toEqual([]);
  });
});
