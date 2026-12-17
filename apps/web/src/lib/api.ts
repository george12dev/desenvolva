'use client';

import { errorBodySchema, type ErrorCode } from '@desenvolva/core';
import { API_URL } from './config';
import { getToken } from './auth';

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | 'offline',
    message: string,
  ) {
    super(message);
  }
}

/** Chamada à API com o token da sessão. Erros viram ApiError com código fixo. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = await getToken();
  if (!token) throw new ApiError('unauthorized', 'Entre para continuar.');
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('offline', 'Sem conexão. Tente de novo quando a internet voltar.');
  }
  if (res.status === 204) return undefined as T;
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const parsed = errorBodySchema.safeParse(json);
    if (parsed.success) throw new ApiError(parsed.data.error.code, parsed.data.error.message);
    throw new ApiError('internal', 'Algo deu errado. Tente de novo em instantes.');
  }
  return json as T;
}
