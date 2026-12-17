import type { ReactNode } from 'react';
import styles from './Page.module.css';

/** Estrutura padrão de uma tela: título, frase de apoio opcional e conteúdo. */
export function Page({
  title,
  lead,
  children,
}: {
  title: string;
  lead?: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        {lead ? <p className={styles.lead}>{lead}</p> : null}
      </header>
      {children}
    </div>
  );
}

/** Estado vazio: diz o que vai aparecer e oferece um próximo passo. */
export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <section className={styles.empty}>
      <p className={styles.emptyTitle}>{title}</p>
      <p className={styles.lead}>{text}</p>
      {action}
    </section>
  );
}
