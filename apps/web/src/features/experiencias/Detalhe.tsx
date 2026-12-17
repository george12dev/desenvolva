'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Experiment } from '@desenvolva/core';
import { findExperience, readingForExperience } from '@desenvolva/content';
import { save } from '@/lib/queue';
import { newId } from '@/lib/useLoad';
import { Button } from '@/ui/Button';
import { ErrorNotice } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import { Tag } from '@/ui/Tag';
import { Antes, type AntesValue } from '../ciclo/Antes';
import { levelName, pillarName } from '../ciclo/labels';
import styles from '../ciclo/ciclo.module.css';

export function Detalhe({ experienceKey }: { experienceKey: string }) {
  const exp = findExperience(experienceKey);
  const router = useRouter();
  const [antes, setAntes] = useState<AntesValue>({ prediction: '', protection: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  if (!exp) return null;
  const reading = readingForExperience(exp.key);

  async function tryIt() {
    setBusy(true);
    setError(null);
    try {
      const saved = await save<Experiment>('POST', '/v1/experiments', {
        id: newId(),
        source: 'catalogo',
        experienceKey: exp!.key,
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
      <div className={styles.stack}>
        <Tag>
          {pillarName(exp.pillar)} · {levelName(exp.level)}
        </Tag>
        <h1 className={styles.title}>{exp.title}</h1>
        <p className={styles.soft}>
          <strong>Para que serve:</strong> {exp.purpose}
        </p>
        <p className={styles.soft}>
          <strong>Quando usar:</strong> {exp.where}. Leva {exp.duration}.
        </p>
      </div>
      <ol className={styles.steps} aria-label="Como fazer">
        {exp.steps.map((s, i) => (
          <li key={s}>
            <span className={styles.num} aria-hidden="true">
              {i + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <Antes value={antes} onChange={setAntes} />
      {error ? <ErrorNotice message={error} /> : null}
      {info ? (
        <p className={styles.small} role="status">
          {info}
        </p>
      ) : null}
      <Button block busy={busy} onClick={() => void tryIt()}>
        Vou tentar
      </Button>
      {reading ? (
        <Link href={`/voce/biblioteca/${reading.key}/`} className={styles.line}>
          <strong>Entender por quê</strong> · {reading.duration}
        </Link>
      ) : null}
    </div>
  );
}
