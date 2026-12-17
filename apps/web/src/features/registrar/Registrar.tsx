'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { LIMITS, PILLARS, PILLAR_NAMES, type OutcomeResponse, type Pillar } from '@desenvolva/core';
import { save as saveOrQueue } from '@/lib/queue';
import { newId } from '@/lib/useLoad';
import { Button } from '@/ui/Button';
import { Choice } from '@/ui/Choice';
import { ErrorNotice } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import { TextField } from '../ciclo/Antes';
import { Done } from '../como-foi/ComoFoi';
import styles from '../ciclo/ciclo.module.css';

/** "Registrar algo que vivi": entra direto no Refletir, sem ter planejado antes. */
export function Registrar() {
  const titleId = useId();
  const [title, setTitle] = useState('');
  const [pillar, setPillar] = useState<Pillar | null>(null);
  const [happened, setHappened] = useState('');
  const [takeaway, setTakeaway] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<OutcomeResponse | 'offline' | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await saveOrQueue<OutcomeResponse>('POST', '/v1/experiments', {
        id: newId(),
        source: 'registro-livre',
        title,
        pillar,
        happened,
        takeaway,
      });
      setDone(res ?? 'offline');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  }

  if (done) return <Done result={done === 'offline' ? null : done} />;

  return (
    <div className={styles.full}>
      <div className={styles.top}>
        <span>Registrar algo que vivi</span>
        <Link href="/hoje/" aria-label="Fechar" className={styles.close}>
          <Icon name="fechar" size={22} />
        </Link>
      </div>
      <h1 className={styles.titleBig}>O que você viveu?</h1>
      <div className={styles.field}>
        <label htmlFor={titleId} className={styles.label}>
          Em poucas palavras
        </label>
        <input
          id={titleId}
          className={styles.input}
          maxLength={LIMITS.title}
          placeholder="Ex.: puxei conversa na fila"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <fieldset className={styles.radios}>
        <legend className={styles.label}>
          Tem a ver com <span className={styles.soft}>· opcional</span>
        </legend>
        <ul className={styles.list}>
          {PILLARS.map((p) => (
            <li key={p}>
              <Choice pressed={pillar === p} onToggle={() => setPillar(pillar === p ? null : p)}>
                {PILLAR_NAMES[p]}
              </Choice>
            </li>
          ))}
        </ul>
      </fieldset>
      <p className={styles.small}>Se quiser, conte mais. Tudo opcional.</p>
      <TextField
        label="O que aconteceu de verdade?"
        max={LIMITS.after}
        value={happened}
        onChange={setHappened}
      />
      <TextField
        label="O que você leva disso?"
        max={LIMITS.takeaway}
        value={takeaway}
        onChange={setTakeaway}
      />
      {error ? <ErrorNotice message={error} /> : null}
      <div className={styles.footer}>
        <Button block busy={busy} disabled={title.trim() === ''} onClick={() => void save()}>
          Salvar
        </Button>
      </div>
    </div>
  );
}
