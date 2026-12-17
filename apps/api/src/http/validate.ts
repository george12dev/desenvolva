import { zValidator } from '@hono/zod-validator';
import type { ZodType } from 'zod';
import { errorResponse } from './errors';

/** Valida o corpo JSON com Zod e responde no formato padrão de erro. Nunca ecoa o texto enviado. */
export const jsonBody = <T extends ZodType>(schema: T) =>
  zValidator('json', schema, (result, c) => {
    if (!result.success) return errorResponse(c, 'validation', 'Dados inválidos.');
  });
