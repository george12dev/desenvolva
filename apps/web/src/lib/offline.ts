"use client";
/* Fila offline: ações feitas sem internet ficam guardadas neste aparelho e são enviadas quando a
   conexão volta, com a hora original (X-Client-Time) e uma chave única (Idempotency-Key) para não duplicar. */
import { ApiError, type ApiFn, type ApiInit } from "@desenvolva/kit";

export interface Pending { key: string; path: string; method: string; body?: unknown; ts: number }
const KEY = "desenvolva.fila";
const listeners = new Set<(n: number) => void>();

/** Ações que não fazem sentido guardar para depois (dependem de resposta na hora). */
// escolhas do personagem dependem do estado atual: precisam de conexão
const NO_QUEUE = [/^\/import$/, /^\/me\/reroll$/, /^\/push/, /^\/export$/, /^\/rpg\/(class|skills|cards|equipment|sockets|quests|bosses$|bosses\/[^/]+$)/];

export function pending(): Pending[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as Pending[]; } catch { return []; }
}
function save(list: Pending[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach(l => l(list.length));
}
export function onPending(cb: (n: number) => void) { listeners.add(cb); cb(pending().length); return () => { listeners.delete(cb); }; }

export const QUEUED = { xp: 0, achievements: [], levelUp: null, queued: true } as const;
export const isQueued = (r: unknown): boolean => !!r && typeof r === "object" && (r as { queued?: boolean }).queued === true;

const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

/** Envolve o cliente da API: GET passa direto; mudanças ganham chave e, sem conexão, vão para a fila. */
export function withOffline(base: ApiFn): ApiFn {
  return async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
    const method = init.method || (init.body ? "POST" : "GET");
    if (method === "GET" || method === "DELETE" && path === "/me" || NO_QUEUE.some(r => r.test(path))) return base<T>(path, init);
    const item: Pending = { key: newKey(), path, method, body: init.body, ts: Date.now() };
    try {
      return await base<T>(path, { ...init, method, headers: { ...init.headers, "Idempotency-Key": item.key } });
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) { save([...pending(), item]); return QUEUED as T; }
      throw e;
    }
  };
}

let flushing = false;
/** Envia a fila em ordem. Para na primeira falha de conexão. Pedidos recusados pela API (4xx) são descartados. */
export async function flush(base: ApiFn): Promise<{ sent: number; dropped: number }> {
  if (flushing) return { sent: 0, dropped: 0 };
  flushing = true;
  let sent = 0, dropped = 0;
  try {
    for (const it of pending()) {
      try {
        await base(it.path, { method: it.method, body: it.body, headers: { "Idempotency-Key": it.key, "X-Client-Time": String(it.ts) } });
        sent++;
      } catch (e) {
        if (e instanceof ApiError && (e.status === 0 || e.status >= 500 || e.status === 401 || e.status === 429)) break;
        dropped++;
      }
      save(pending().filter(p => p.key !== it.key));
    }
  } finally { flushing = false; }
  return { sent, dropped };
}
