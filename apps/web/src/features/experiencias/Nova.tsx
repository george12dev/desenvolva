'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LIMITS, PILLARS, PILLAR_NAMES, type Experiment, type Pillar } from '@desenvolva/core';
import { save as saveOrQueue } from '@/lib/queue';
import { newId } from '@/lib/useLoad';
import { Button } from '@/ui/Button';
import { Choice } from '@/ui/Choice';
import { ErrorNotice } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import { Antes, type AntesValue } from '../ciclo/Antes';
import styles from '../ciclo/ciclo.module.css';

/** "Criar a minha": a pessoa escreve a própria experiência. Só o título é obrigatório. */
export function Nova() {
  const router = useRouter();
  const titleId = useId();
  const [title, setTitle] = useState('');
  const [pillar, setPillar] = useState<Pillar | null>(null);
  const [antes, setAntes] = useState<AntesValue>({ prediction: '', protection: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const saved = await saveOrQueue<Experiment>('POST', '/v1/experiments', {
        id: newId(),
        source: 'propria',
        title,
        pillar,
        ...antes,
      });
      if (!saved) {
        setInfo(
          'Sem internet agora. Ficou guardado no aparelho e vai sozinho quando a conexão voltar.',
        );
        setBusy(false);
        return;
      }
      router.push('/hoje/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
      setBusy(false);
    }
  }

  return (
    <div className={styles.screen}>
      <Link href="/experiencias/" className={styles.back}>
        <Icon name="voltar" size={20} />
        <span>Experiências</span>
      </Link>
      <h1 className={styles.title}>Criar a minha</h1>
      <div className={styles.field}>
        <label htmlFor={titleId} className={styles.label}>
          O que você vai tentar?
        </label>
        <input
          id={titleId}
          className={styles.input}
          maxLength={LIMITS.title}
          placeholder="Ex.: ir à aula de dança experimental"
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
      <Antes value={antes} onChange={setAntes} />
      {error ? <ErrorNotice message={error} /> : null}
      {info ? (
        <p className={styles.small} role="status">
          {info}
        </p>
      ) : null}
      <Button block busy={busy} disabled={title.trim() === ''} onClick={() => void save()}>
        Vou tentar
      </Button>
    </div>
  );
}
