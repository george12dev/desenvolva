'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Icon } from './icons';
import { TABS, isActive } from './tabs';
import styles from './AppShell.module.css';

/** Moldura do app: abas embaixo no celular, coluna à esquerda a partir de 900 px. */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  return (
    <div className={styles.shell}>
      <a href="#conteudo" className={styles.skip}>
        Pular para o conteúdo
      </a>
      <nav aria-label="Principal" className={styles.nav}>
        <span className={styles.brand}>desenvolva</span>
        {TABS.map((t) => {
          const active = isActive(pathname, t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={styles.tab}
              aria-current={active ? 'page' : undefined}
            >
              <Icon name={t.icon} />
              <span>{t.label}</span>
            </Link>
          );
        })}
      </nav>
      <main id="conteudo" className={styles.main}>
        {children}
      </main>
    </div>
  );
}
