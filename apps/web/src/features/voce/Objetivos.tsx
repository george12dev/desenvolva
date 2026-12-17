'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MeResponse } from '@desenvolva/core';
import { GOALS } from '@desenvolva/content';
import { useCurrentMe, useReloadMe } from '@/features/conta/Gate';
import { api } from '@/lib/api';
import { Button } from '@/ui/Button';
import { Choice } from '@/ui/Choice';
import { ErrorNotice } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import styles from '../ciclo/ciclo.module.css';

/** Trocar objetivos quando quiser, sem limite. */
export function Objetivos() {
  const me = useCurrentMe();
  const reloadMe = useReloadMe();
  const router = useRouter();
  const [picked, setPicked] = useState<string[]>(me.goals);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggle = (k: string) =>
    setPicked((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await api<MeResponse>('PUT', '/v1/me/goals', { goals: picked });
      router.push('/voce/');
      await reloadMe();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
      setBusy(false);
    }
  }

  return (
    <div className={styles.screen}>
      <Link href="/voce/" className={styles.back}>
        <Icon name="voltar" size={20} />
        <span>Você</span>
      </Link>
      <div className={styles.stack}>
        <h1 className={styles.title}>Seus objetivos</h1>
        <p className={styles.soft}>Escolha quantos quiser. O Hoje vai alternando entre eles.</p>
      </div>
      <ul className={styles.list} aria-label="Objetivos">
        {GOALS.map((g) => (
          <li key={g.key}>
            <Choice pressed={picked.includes(g.key)} onToggle={() => toggle(g.key)}>
              {g.label}
            </Choice>
          </li>
        ))}
      </ul>
      {error ? <ErrorNotice message={error} /> : null}
      <Button block busy={busy} disabled={picked.length === 0} onClick={() => void save()}>
        Salvar
      </Button>
    </div>
  );
}
