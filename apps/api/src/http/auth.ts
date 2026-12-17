import { createMiddleware } from 'hono/factory';
import { AppError } from './errors';
import type { AppEnv } from './types';

/** Lê o token do cabeçalho, confere e guarda só o id da pessoa. */
export const requireUser = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new AppError('unauthorized', 'Entre para continuar.');
  try {
    c.set('userId', await c.var.deps.verifyToken(token));
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError('unauthorized', 'Sessão inválida ou expirada. Entre de novo.');
  }
  await next();
});
