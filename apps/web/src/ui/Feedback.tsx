import type { ReactNode } from 'react';
import styles from './Feedback.module.css';

/** Aviso de erro: diz o que houve e oferece uma saída. Nunca culpa a pessoa. */
export function ErrorNotice({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className={styles.notice} role="alert">
      <p className={styles.error}>{message}</p>
      {action}
    </div>
  );
}

/** Silhueta do conteúdo enquanto carrega (sem rodinha). */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  const widths = ['80%', '95%', '60%', '70%'];
  return (
    <div className={styles.skeleton} aria-busy="true" aria-label="Carregando">
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={styles.bar} style={{ width: widths[i % widths.length] }} />
      ))}
    </div>
  );
}

/** Etapas de um fluxo curto (ex.: onboarding). */
export function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className={styles.progress}>
      <div className={styles.track} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <div key={i} className={`${styles.seg} ${i < step ? styles.on : ''}`} />
        ))}
      </div>
      <span>
        {step} de {total}
      </span>
    </div>
  );
}
