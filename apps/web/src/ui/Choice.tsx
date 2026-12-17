import type { ReactNode } from 'react';
import styles from './Choice.module.css';

/** Escolha que liga e desliga (vários podem ficar marcados). */
export function Choice({
  pressed,
  onToggle,
  children,
}: {
  pressed: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" className={styles.choice} aria-pressed={pressed} onClick={onToggle}>
      <span className={styles.label}>{children}</span>
      <span className={styles.dot} aria-hidden="true">
        {pressed ? (
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        ) : null}
      </span>
    </button>
  );
}
