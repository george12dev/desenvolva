import { createRemoteJWKSet, jwtVerify, SignJWT } from 'jose';
import { AppError } from '../http/errors';

export interface AuthConfig {
  /** Endereço do projeto Supabase (produção). */
  supabaseUrl?: string;
  /** Segredo do login de teste. Só existe em desenvolvimento e testes. */
  devAuthSecret?: string;
  environment?: string;
}

export type VerifyToken = (token: string) => Promise<string>;

const DEV_ISSUER = 'desenvolva-dev';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/** Devolve a função que confere o token e retorna o id da pessoa. */
export function createVerifier(config: AuthConfig): VerifyToken {
  if (config.devAuthSecret) {
    if (config.environment === 'production') {
      throw new Error('Login de teste não pode ser ligado em produção.');
    }
    const key = new TextEncoder().encode(config.devAuthSecret);
    return async (token) => subjectOf(await jwtVerify(token, key, { issuer: DEV_ISSUER }));
  }
  if (!config.supabaseUrl) throw new Error('SUPABASE_URL não configurado.');
  const issuer = `${config.supabaseUrl}/auth/v1`;
  let jwks = jwksCache.get(issuer);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
    jwksCache.set(issuer, jwks);
  }
  const keySet = jwks;
  return async (token) =>
    subjectOf(await jwtVerify(token, keySet, { issuer, audience: 'authenticated' }));
}

function subjectOf(result: { payload: { sub?: string } }): string {
  const sub = result.payload.sub;
  if (!sub || !UUID.test(sub)) throw new AppError('unauthorized', 'Sessão inválida.');
  return sub;
}

/** Cria um token do login de teste (desenvolvimento e testes). */
export async function signDevToken(secret: string, userId: string, expiresIn = '7d') {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer(DEV_ISSUER)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(new TextEncoder().encode(secret));
}
