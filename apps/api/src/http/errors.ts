import type { Context } from 'hono';
import { ERROR_STATUS, type ErrorBody, type ErrorCode } from '@desenvolva/core';

/** Erro de domínio/aplicação com código fixo. Nunca carregar texto do usuário na mensagem. */
export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export function errorResponse(c: Context, code: ErrorCode, message: string) {
  const body: ErrorBody = { error: { code, message } };
  return c.json(body, ERROR_STATUS[code] as 400);
}
