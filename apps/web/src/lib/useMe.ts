'use client';

import { useCallback, useEffect, useState } from 'react';
import type { MeResponse } from '@desenvolva/core';
import { api, ApiError } from './api';

export type MeState =
  | { status: 'loading' }
  | { status: 'ready'; me: MeResponse }
  | { status: 'signed-out' }
  | { status: 'error'; message: string };

async function fetchMe(): Promise<MeState> {
  try {
    return { status: 'ready', me: await api<MeResponse>('GET', '/v1/me') };
  } catch (err) {
    if (err instanceof ApiError && err.code === 'unauthorized') return { status: 'signed-out' };
    return { status: 'error', message: err instanceof Error ? err.message : 'Erro.' };
  }
}

export function useMe() {
  const [state, setState] = useState<MeState>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    void fetchMe().then((next) => {
      if (alive) setState(next);
    });
    return () => {
      alive = false;
    };
  }, []);
  const reload = useCallback(async () => {
    setState({ status: 'loading' });
    setState(await fetchMe());
  }, []);
  return { state, reload };
}

/** Para onde a pessoa deve ir, dado o estado do perfil. null = pode ficar. */
export function routeFor(state: MeState): '/entrar/' | '/comecar/' | null {
  if (state.status === 'signed-out') return '/entrar/';
  if (state.status !== 'ready') return null;
  const { me } = state;
  if (me.needsConsent || !me.profile?.onboardedAt) return '/comecar/';
  return null;
}
