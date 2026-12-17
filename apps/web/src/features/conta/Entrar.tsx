'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from '@/lib/auth';
import { AUTH_MODE } from '@/lib/config';
import { Button } from '@/ui/Button';
import { ErrorNotice } from '@/ui/Feedback';
import styles from '@/features/onboarding/Onboarding.module.css';

export function Entrar() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function go() {
    setBusy(true);
    setError(null);
    try {
      await signIn();
      if (AUTH_MODE === 'local') router.replace('/hoje/');
    } catch {
      setError('Não deu para entrar agora. Tente de novo em instantes.');
      setBusy(false);
    }
  }

  return (
    <main className={styles.screen}>
      <span className={styles.brand}>desenvolva</span>
      <h1 className={styles.title}>Menos preocupação. Mais vida.</h1>
      <p className={styles.lead}>
        Pequenas experiências na vida real para se preocupar menos com o que pensam e participar
        mais.
      </p>
      {error ? <ErrorNotice message={error} /> : null}
      <div className={styles.footer}>
        <Button block busy={busy} onClick={() => void go()}>
          {AUTH_MODE === 'local' ? 'Entrar (modo local)' : 'Entrar com Google'}
        </Button>
        <p className={styles.hint}>Só para maiores de 18 anos.</p>
      </div>
    </main>
  );
}
