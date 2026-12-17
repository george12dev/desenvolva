import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { routePath } from 'hono/route';
import type { Env } from './env';
import { AppError, errorResponse } from './http/errors';

export function createApp() {
  const app = new Hono<{ Bindings: Env }>();

  app.use('/v1/*', async (c, next) => {
    const origin = c.env?.WEB_ORIGIN ?? 'http://localhost:3000';
    return cors({ origin, allowHeaders: ['Authorization', 'Content-Type'], maxAge: 600 })(c, next);
  });

  app.get('/health', (c) => c.json({ ok: true }));

  app.notFound((c) => errorResponse(c, 'not_found', 'Rota não encontrada.'));

  app.onError((err, c) => {
    if (err instanceof AppError) return errorResponse(c, err.code, err.message);
    // Log sem conteúdo do usuário: só rota e tipo do erro.
    console.error(JSON.stringify({ level: 'error', path: routePath(c, -1), kind: err.name }));
    return errorResponse(c, 'internal', 'Algo deu errado. Tente de novo em instantes.');
  });

  return app;
}
