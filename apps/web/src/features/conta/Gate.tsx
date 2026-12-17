'use client';

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { MeResponse } from '@desenvolva/core';
import { flushQueue } from '@/lib/queue';
import { routeFor, useMe } from '@/lib/useMe';
import { Button } from '@/ui/Button';
import { ErrorNotice, Skeleton } from '@/ui/Feedback';
import pageStyles from '@/ui/Page.module.css';

const MeContext = createContext<{ me: MeResponse; reload: () => Promise<void> } | null>(null);

/** Perfil da pessoa já carregado (só dentro das abas). */
export function useCurrentMe() {
  const ctx = useContext(MeContext);
  if (!ctx) throw new Error('useCurrentMe fora do Gate');
  return ctx.me;
}

/** Busca o perfil de novo (ex.: depois de trocar objetivos). */
export function useReloadMe() {
  const ctx = useContext(MeContext);
  if (!ctx) throw new Error('useReloadMe fora do Gate');
  return ctx.reload;
}

/** Só mostra as abas para quem entrou, aceitou e terminou o onboarding. */
export function Gate({ children }: { children: ReactNode }) {
  const { state, reload } = useMe();
  const router = useRouter();
  const target = routeFor(state);

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

  // Envia o que ficou guardado sem internet, ao abrir e quando a conexão volta.
  const ready = state.status === 'ready';
  useEffect(() => {
    if (!ready) return;
    void flushQueue();
    const onOnline = () => void flushQueue();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [ready]);

  if (state.status === 'error') {
    return (
      <div className={pageStyles.page}>
        <ErrorNotice
          message={state.message}
          action={
            <Button variant="outline" onClick={() => void reload()}>
              Tentar de novo
            </Button>
          }
        />
      </div>
    );
  }
  if (state.status !== 'ready' || target) {
    return (
      <div className={pageStyles.page}>
        <Skeleton lines={4} />
      </div>
    );
  }
  return <MeContext.Provider value={{ me: state.me, reload }}>{children}</MeContext.Provider>;
}
