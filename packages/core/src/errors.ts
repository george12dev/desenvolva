import { z } from 'zod';

/** Códigos fixos de erro da API. A mensagem nunca repete o que a pessoa escreveu. */
export const ERROR_CODES = [
  'unauthorized',
  'consent_required',
  'validation',
  'not_found',
  'rate_limited',
  'internal',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const ERROR_STATUS: Record<ErrorCode, number> = {
  unauthorized: 401,
  consent_required: 403,
  validation: 400,
  not_found: 404,
  rate_limited: 429,
  internal: 500,
};

export const errorBodySchema = z.object({
  error: z.object({ code: z.enum(ERROR_CODES), message: z.string() }),
});
export type ErrorBody = z.infer<typeof errorBodySchema>;
