import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './Button.module.css';

type Variant = 'primary' | 'outline' | 'text';

function cls(variant: Variant, block?: boolean) {
  return [styles.base, styles[variant], block ? styles.block : ''].filter(Boolean).join(' ');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  block?: boolean;
  busy?: boolean;
}

/** Botão do design system. Um "primary" por tela. */
export function Button({ variant = 'primary', block, busy, children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cls(variant, block)}
      aria-busy={busy || undefined}
      disabled={rest.disabled || busy}
    >
      {children}
    </button>
  );
}

interface ButtonLinkProps {
  href: string;
  variant?: Variant;
  block?: boolean;
  children: ReactNode;
}

export function ButtonLink({ href, variant = 'primary', block, children }: ButtonLinkProps) {
  return (
    <Link href={href} className={cls(variant, block)}>
      {children}
    </Link>
  );
}
