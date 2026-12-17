'use client';

import { useEffect } from 'react';

/** Registra o service worker (abre sem internet). Fora dos testes automatizados. */
export function RegisterSW() {
  useEffect(() => {
    if (!('serviceWorker' in navigator) || navigator.webdriver) return;
    void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }, []);
  return null;
}
