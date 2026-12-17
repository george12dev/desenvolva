import { beforeAll, describe, expect, it } from 'vitest';
import { CONSENT_VERSION, errorBodySchema, meResponseSchema } from '@desenvolva/core';
import { createApp } from './app';
import type { Db } from './db/client';
import { createPgliteDb } from './db/pglite';
import { createVerifier, signDevToken } from './infra/auth';

const SECRET = 'segredo-de-teste';
const ORIGIN = 'https://exemplo.dev';
const ANA = '11111111-1111-4111-8111-111111111111';
const BETO = '22222222-2222-4222-8222-222222222222';

let db: Db;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  db = await createPgliteDb();
  const verifyToken = createVerifier({ devAuthSecret: SECRET, environment: 'test' });
  app = createApp({ webOrigin: ORIGIN, deps: () => ({ db, verifyToken }) });
});

async function call(userId: string | null, method: string, path: string, body?: unknown) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (userId) headers.Authorization = `Bearer ${await signDevToken(SECRET, userId)}`;
  const res = await app.request(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as unknown };
}

const errorCode = (json: unknown) => errorBodySchema.parse(json).error.code;

describe('base', () => {
  it('responde /health sem login', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
  });

  it('CORS só libera o endereço do site', async () => {
    const res = await app.request('/v1/me', {
      method: 'OPTIONS',
      headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'GET' },
    });
    expect(res.headers.get('access-control-allow-origin')).toBe(ORIGIN);
  });
});

describe('login', () => {
  it('sem token: 401 no formato padrão', async () => {
    const r = await call(null, 'GET', '/v1/me');
    expect(r.status).toBe(401);
    expect(errorCode(r.json)).toBe('unauthorized');
  });

  it('token com outra assinatura: 401', async () => {
    const forged = await signDevToken('outro-segredo', ANA);
    const res = await app.request('/v1/me', { headers: { Authorization: `Bearer ${forged}` } });
    expect(res.status).toBe(401);
  });

  it('login de teste não liga em produção', () => {
    expect(() => createVerifier({ devAuthSecret: 'x', environment: 'production' })).toThrow();
  });

  it('rota desconhecida com login: 404 padrão', async () => {
    const r = await call(ANA, 'GET', '/v1/nada');
    expect(r.status).toBe(404);
    expect(errorCode(r.json)).toBe('not_found');
  });
});

describe('perfil, aceite e objetivos', () => {
  it('pessoa nova precisa aceitar', async () => {
    const r = await call(ANA, 'GET', '/v1/me');
    const me = meResponseSchema.parse(r.json);
    expect(me).toEqual({ profile: null, goals: [], needsConsent: true });
  });

  it('não grava objetivos antes do aceite', async () => {
    const r = await call(ANA, 'PUT', '/v1/me/goals', { goals: ['mais-confianca'] });
    expect(r.status).toBe(403);
    expect(errorCode(r.json)).toBe('consent_required');
  });

  it('recusa versão antiga do aceite', async () => {
    const r = await call(ANA, 'PUT', '/v1/me/consent', { version: CONSENT_VERSION + 1 });
    expect(r.status).toBe(400);
  });

  it('aceite cria o perfil', async () => {
    const r = await call(ANA, 'PUT', '/v1/me/consent', { version: CONSENT_VERSION });
    const me = meResponseSchema.parse(r.json);
    expect(me.needsConsent).toBe(false);
    expect(me.profile?.onboardedAt).toBeNull();
  });

  it('não encerra o onboarding sem objetivo', async () => {
    const r = await call(ANA, 'POST', '/v1/me/onboarding');
    expect(r.status).toBe(400);
  });

  it('guarda quantos objetivos a pessoa quiser e troca a lista', async () => {
    const all = [
      'mais-confianca',
      'menos-autocobranca',
      'gostar-de-mim',
      'agir-inseguro',
      'conversar-facil',
    ];
    let me = meResponseSchema.parse((await call(ANA, 'PUT', '/v1/me/goals', { goals: all })).json);
    expect(me.goals).toEqual([...all].sort());
    me = meResponseSchema.parse(
      (
        await call(ANA, 'PUT', '/v1/me/goals', {
          goals: ['mais-confianca', 'menos-opiniao-alheia'],
        })
      ).json,
    );
    expect(me.goals).toEqual(['mais-confianca', 'menos-opiniao-alheia']);
  });

  it('recusa objetivo desconhecido sem repetir o texto enviado', async () => {
    const r = await call(ANA, 'PUT', '/v1/me/goals', { goals: ['segredo-da-ana'] });
    expect(r.status).toBe(400);
    expect(JSON.stringify(r.json)).not.toContain('segredo-da-ana');
  });

  it('encerra o onboarding', async () => {
    const me = meResponseSchema.parse((await call(ANA, 'POST', '/v1/me/onboarding')).json);
    expect(me.profile?.onboardedAt).not.toBeNull();
  });

  it('uma pessoa não vê os dados da outra', async () => {
    const me = meResponseSchema.parse((await call(BETO, 'GET', '/v1/me')).json);
    expect(me).toEqual({ profile: null, goals: [], needsConsent: true });
  });
});
