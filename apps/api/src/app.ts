import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { routePath } from 'hono/route';
import { AppError, errorResponse } from './http/errors';
import { requireUser } from './http/auth';
import { experimentRoutes, progressRoutes, todayRoutes } from './http/experiments';
import { meRoutes } from './http/me';
import type { AppEnv, Deps } from './http/types';

export interface AppOptions {
  webOrigin: string;
  /** Monta as dependências (banco, verificação do login) para cada requisição. */
  deps: (env: unknown) => Deps | Promise<Deps>;
}

export function createApp(options: AppOptions) {
  const app = new Hono<AppEnv>();

  app.use(
    '/v1/*',
    cors({
      origin: options.webOrigin,
      allowHeaders: ['Authorization', 'Content-Type'],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      maxAge: 600,
    }),
  );

  app.get('/health', (c) => c.json({ ok: true }));

  app.use('/v1/*', async (c, next) => {
    c.set('deps', await options.deps(c.env));
    await next();
  });
  app.use('/v1/*', requireUser);
  app.route('/v1/me', meRoutes);
  app.route('/v1/today', todayRoutes);
  app.route('/v1/experiments', experimentRoutes);
  app.route('/v1/progress', progressRoutes);

  app.notFound((c) => errorResponse(c, 'not_found', 'Rota não encontrada.'));

  app.onError((err, c) => {
    if (err instanceof AppError) return errorResponse(c, err.code, err.message);
    // Corpo ausente ou JSON malformado.
    if (err instanceof HTTPException && err.status === 400) {
      return errorResponse(c, 'validation', 'Dados inválidos.');
    }
    // Log sem conteúdo do usuário: só rota e tipo do erro.
    console.error(JSON.stringify({ level: 'error', path: routePath(c, -1), kind: err.name }));
    return errorResponse(c, 'internal', 'Algo deu errado. Tente de novo em instantes.');
  });

  return app;
}
