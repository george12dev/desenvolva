/* Limite de pedidos. No Cloudflare usa o binding de Rate Limiting (grátis, por localidade);
   no Node e nos testes, uma janela deslizante em memória. */
export type Limiter = (key: string) => Promise<boolean>;

export function memoryLimiter(limit: number, periodMs: number): Limiter {
  const hits = new Map<string, number[]>();
  return async key => {
    const now = Date.now();
    const arr = (hits.get(key) ?? []).filter(t => now - t < periodMs);
    if (arr.length >= limit) { hits.set(key, arr); return false; }
    arr.push(now); hits.set(key, arr);
    if (hits.size > 10_000) for (const [k, v] of hits) if (!v.some(t => now - t < periodMs)) hits.delete(k);
    return true;
  };
}

/** Binding do Workers: `env.RATE_WRITES.limit({ key })`. */
export interface RateLimitBinding { limit: (o: { key: string }) => Promise<{ success: boolean }> }
export const bindingLimiter = (b: RateLimitBinding): Limiter => async key => (await b.limit({ key })).success;
