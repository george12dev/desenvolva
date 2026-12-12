"use client";
/* Dados pessoais guardados neste aparelho: a última cópia do estado (para abrir sem internet)
   e a fila de ações feitas offline. Têm diário, experimentos e pensamentos, por isso:
   - ficam marcados com a conta (uid) e só valem para ela;
   - são apagados ao sair, ao excluir a conta ou quando não há mais ninguém conectado. */
import type { Content, UserState } from "@desenvolva/shared";
import { QUEUE_KEY, setQueueOwner } from "./offline";

export const CACHE_KEY = "desenvolva.cache";
interface Cached { uid?: string; content?: Content; state?: UserState }

const read = (): Cached | null => { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "null") as Cached | null; } catch { return null; } };

/** Última cópia salva, só se for desta conta. */
export function readCache(uid: string): { content: Content; state: UserState } | null {
  const c = read();
  return c?.uid === uid && c.content && c.state ? { content: c.content, state: c.state } : null;
}

export function writeCache(uid: string, part: { content?: Content; state?: UserState }) {
  const c = read();
  const base = c?.uid === uid ? c : {};
  try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ...base, ...part, uid })); } catch { /* sem espaço */ }
}

/** Apaga a cópia do estado e a fila offline deste aparelho. */
export function clearLocalData() {
  setQueueOwner(null);
  try { localStorage.removeItem(CACHE_KEY); localStorage.removeItem(QUEUE_KEY); } catch { /* sem armazenamento */ }
}
