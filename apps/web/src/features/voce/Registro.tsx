'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { Experiment } from '@desenvolva/core';
import { api } from '@/lib/api';
import { useLoad } from '@/lib/useLoad';
import { Button, ButtonLink } from '@/ui/Button';
import { ErrorNotice, Skeleton } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import { pillarName } from '../ciclo/labels';
import { STATUS_LABEL, shortDate } from './Historico';
import styles from '../ciclo/ciclo.module.css';

const QUESTIONS: { key: keyof Experiment; label: string }[] = [
  { key: 'prediction', label: 'O que você achava que ia acontecer' },
  { key: 'protection', label: 'O que costumava fazer para se proteger' },
  { key: 'happened', label: 'O que aconteceu de verdade' },
  { key: 'different', label: 'Foi diferente do que esperava?' },
  { key: 'takeaway', label: 'O que você leva disso' },
];

/** Um registro do histórico: ler, editar o "como foi" ou apagar. */
export function Registro() {
  const id = useSearchParams().get('id');
  const { state } = useLoad<Experiment>(id ? `/v1/experiments/${id}` : null);
  return (
    <div className={styles.screen}>
      <Link href="/voce/historico/" className={styles.back}>
        <Icon name="voltar" size={20} />
        <span>Histórico</span>
      </Link>
      {!id || state.status === 'error' ? (
        <ErrorNotice
          message={state.status === 'error' ? state.message : 'Registro não encontrado.'}
        />
      ) : state.status === 'loading' ? (
        <Skeleton lines={4} />
      ) : (
        <Detail e={state.data} />
      )}
    </div>
  );
}

function Detail({ e }: { e: Experiment }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await api<void>('DELETE', `/v1/experiments/${e.id}`);
      router.replace('/voce/historico/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
      setBusy(false);
    }
  }

  const answers = QUESTIONS.filter((q) => e[q.key]);
  return (
    <>
      <div className={styles.stack}>
        <p className={styles.small}>
          {[STATUS_LABEL[e.status], pillarName(e.pillar), shortDate(e.outcomeAt ?? e.createdAt)]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <h1 className={styles.title}>{e.title}</h1>
      </div>
      {answers.map((q) => (
        <div key={q.key} className={styles.qa}>
          <p className={styles.label}>{q.label}</p>
          <p>{e[q.key]}</p>
        </div>
      ))}
      <ButtonLink href={`/como-foi/?id=${e.id}`} variant="outline">
        {e.status === 'planejada' ? 'Contar como foi' : 'Editar como foi'}
      </ButtonLink>
      {error ? <ErrorNotice message={error} /> : null}
      {confirm ? (
        <div className={styles.note} role="group" aria-label="Confirmar">
          <p className={styles.itemTitle}>Apagar este registro?</p>
          <p className={styles.soft}>Ele some do histórico e não dá para desfazer.</p>
          <div className={styles.actions}>
            <Button busy={busy} onClick={() => void remove()}>
              Apagar
            </Button>
            <Button variant="text" onClick={() => setConfirm(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="text" onClick={() => setConfirm(true)}>
          <span className={styles.danger}>Apagar registro</span>
        </Button>
      )}
    </>
  );
}
