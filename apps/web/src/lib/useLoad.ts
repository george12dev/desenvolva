'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

export type LoadState<T> =
  { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; message: string };

async function fetchState<T>(path: string): Promise<LoadState<T>> {
  try {
    return { status: 'ready', data: await api<T>('GET', path) };
  } catch (err) {
    return { status: 'error', message: err instanceof Error ? err.message : 'Erro.' };
  }
}

/** Busca um recurso da API ao abrir a tela. `reload` busca de novo sem piscar a tela. */
export function useLoad<T>(path: string | null) {
  const [state, setState] = useState<LoadState<T>>({ status: 'loading' });
  useEffect(() => {
    if (!path) return;
    let alive = true;
    void fetchState<T>(path).then((next) => {
      if (alive) setState(next);
    });
    return () => {
      alive = false;
    };
  }, [path]);
  const reload = useCallback(async () => {
    if (path) setState(await fetchState<T>(path));
  }, [path]);
  return { state, reload };
}

/** Id gerado no aparelho: reenviar o mesmo registro nunca duplica. */
export const newId = () => crypto.randomUUID();
