'use client';

import { api, ApiError } from './api';

/**
 * Fila no aparelho para gravações feitas sem internet.
 * Cada registro já leva o id gerado no aparelho, então reenviar nunca duplica.
 */
const KEY = 'desenvolva.fila';

interface Pending {
  method: 'POST' | 'PATCH';
  path: string;
  body: unknown;
}

function read(): Pending[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Pending[]) : [];
  } catch {
    return [];
  }
}

function write(items: Pending[]) {
  if (items.length) localStorage.setItem(KEY, JSON.stringify(items));
  else localStorage.removeItem(KEY);
}

export const pendingCount = () => read().length;
export const clearQueue = () => localStorage.removeItem(KEY);

/** Grava agora; sem internet, guarda na fila e devolve null. */
export async function save<T>(method: Pending['method'], path: string, body: unknown) {
  try {
    return await api<T>(method, path, body);
  } catch (err) {
    if (err instanceof ApiError && err.code === 'offline') {
      write([...read(), { method, path, body }]);
      return null;
    }
    throw err;
  }
}

let flushing = false;

/** Envia o que ficou na fila, em ordem. Para no primeiro "sem conexão". */
export async function flushQueue() {
  if (flushing) return;
  flushing = true;
  try {
    let items = read();
    while (items.length) {
      const [first, ...rest] = items;
      try {
        await api(first!.method, first!.path, first!.body);
      } catch (err) {
        // Sem conexão ou sem login: tenta depois. Outro erro: o registro não tem como entrar.
        if (err instanceof ApiError && (err.code === 'offline' || err.code === 'unauthorized'))
          break;
      }
      items = rest;
      write(items);
    }
  } finally {
    flushing = false;
  }
}
