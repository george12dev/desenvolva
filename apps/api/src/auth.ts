/* Verificação do token do Supabase Auth.
   Com SUPABASE_JWT_SECRET usa HS256 (chave legada); sem ela, usa as chaves públicas (JWKS) do projeto. */
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

export interface AuthUser { id: string; email: string | null }
export type Verifier = (token: string) => Promise<AuthUser | null>;

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

export function supabaseVerifier(env: { SUPABASE_URL?: string; SUPABASE_JWT_SECRET?: string }): Verifier {
  return async token => {
    try {
      let payload: JWTPayload;
      if (env.SUPABASE_JWT_SECRET) {
        ({ payload } = await jwtVerify(token, new TextEncoder().encode(env.SUPABASE_JWT_SECRET), { audience: "authenticated" }));
      } else {
        if (!env.SUPABASE_URL) throw new Error("SUPABASE_URL ausente");
        const url = env.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/.well-known/jwks.json";
        let jwks = jwksCache.get(url);
        if (!jwks) { jwks = createRemoteJWKSet(new URL(url)); jwksCache.set(url, jwks); }
        ({ payload } = await jwtVerify(token, jwks, { audience: "authenticated" }));
      }
      if (!payload.sub) return null;
      return { id: payload.sub, email: typeof payload.email === "string" ? payload.email : null };
    } catch {
      return null;
    }
  };
}
