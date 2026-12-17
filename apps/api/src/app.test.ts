import { describe, expect, it } from 'vitest';
import { errorBodySchema } from '@desenvolva/core';
import { createApp } from './app';

const env = { WEB_ORIGIN: 'https://exemplo.dev' };

describe('API base', () => {
  it('responde /health', async () => {
    const res = await createApp().request('/health', {}, env);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it('rota desconhecida devolve erro no formato padrão', async () => {
    const res = await createApp().request('/v1/nada', {}, env);
    expect(res.status).toBe(404);
    const body = errorBodySchema.parse(await res.json());
    expect(body.error.code).toBe('not_found');
  });

  it('CORS só libera o endereço do site', async () => {
    const res = await createApp().request(
      '/v1/nada',
      {
        method: 'OPTIONS',
        headers: { Origin: 'https://exemplo.dev', 'Access-Control-Request-Method': 'GET' },
      },
      env,
    );
    expect(res.headers.get('access-control-allow-origin')).toBe('https://exemplo.dev');
  });
});
