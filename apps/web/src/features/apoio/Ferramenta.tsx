'use client';

import { useState } from 'react';
import Link from 'next/link';
import { findMoment, findReading, findTool } from '@desenvolva/content';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { Ajuda } from './Ajuda';
import styles from '../ciclo/ciclo.module.css';

/** Uma ferramenta do momento escolhido. "Ver outra" alterna quando há duas. */
export function Ferramenta({ momentKey }: { momentKey: string }) {
  const moment = findMoment(momentKey);
  const [i, setI] = useState(0);
  if (!moment) return null;
  const tool = findTool(moment.tools[i % moment.tools.length]!);
  const reading = findReading(moment.read);
  if (!tool) return null;

  return (
    <div className={styles.screen}>
      <Link href="/apoio/" className={styles.back}>
        <Icon name="voltar" size={20} />
        <span>Apoio</span>
      </Link>
      <div className={styles.stack}>
        <p className={styles.small}>{moment.label}</p>
        <h1 className={styles.title}>{tool.title}</h1>
        <p className={styles.small}>{tool.duration}</p>
      </div>
      <ol className={styles.steps} aria-label="Passos">
        {tool.steps.map((s, n) => (
          <li key={s}>
            <span className={styles.num} aria-hidden="true">
              {n + 1}
            </span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
      <p className={styles.quote}>{tool.closing}</p>
      <div className={styles.actions}>
        {moment.tools.length > 1 ? (
          <Button variant="outline" onClick={() => setI(i + 1)}>
            Ver outra
          </Button>
        ) : null}
        {reading ? (
          <Link href={`/voce/biblioteca/${reading.key}/`} className={styles.line}>
            <strong>Entender por quê</strong> · {reading.duration}
          </Link>
        ) : null}
      </div>
      <Ajuda />
    </div>
  );
}
