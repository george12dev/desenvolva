'use client';

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import type { MeResponse } from '@desenvolva/core';
import { routeFor, useMe } from '@/lib/useMe';
import { Button } from '@/ui/Button';
import { ErrorNotice, Skeleton } from '@/ui/Feedback';
import pageStyles from '@/ui/Page.module.css';

const MeContext = createContext<MeResponse | null>(null);

/** Perfil da pessoa já carregado (só dentro das abas). */
export function useCurrentMe() {
  const me = useContext(MeContext);
  if (!me) throw new Error('useCurrentMe fora do Gate');
  return me;
}

/** Só mostra as abas para quem entrou, aceitou e terminou o onboarding. */
export function Gate({ children }: { children: ReactNode }) {
  const { state, reload } = useMe();
  const router = useRouter();
  const target = routeFor(state);

  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);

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
  return <MeContext.Provider value={state.me}>{children}</MeContext.Provider>;
}
