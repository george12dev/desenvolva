'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  LIMITS,
  type Experiment,
  type OutcomeInput,
  type OutcomeResponse,
  type OutcomeStatus,
} from '@desenvolva/core';
import { findExperience } from '@desenvolva/content';
import { save } from '@/lib/queue';
import { useLoad } from '@/lib/useLoad';
import { Button, ButtonLink } from '@/ui/Button';
import { ErrorNotice, Skeleton } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import { TextField } from '../ciclo/Antes';
import { metaLine } from '../ciclo/labels';
import styles from '../ciclo/ciclo.module.css';

const OPTIONS: { value: OutcomeStatus; label: string }[] = [
  { value: 'fiz', label: 'Fiz' },
  { value: 'fiz-parte', label: 'Fiz uma parte' },
  { value: 'nao-rolou', label: 'Não rolou hoje' },
];

export function ComoFoi() {
  const id = useSearchParams().get('id');
  const { state } = useLoad<Experiment>(id ? `/v1/experiments/${id}` : null);

  if (!id) return <Missing />;
  if (state.status === 'loading') {
    return (
      <div className={styles.full}>
        <Skeleton lines={4} />
      </div>
    );
  }
  if (state.status === 'error') return <Missing message={state.message} />;
  return <Form experiment={state.data} />;
}

function Missing({ message = 'Não achamos esse registro.' }: { message?: string }) {
  return (
    <div className={styles.full}>
      <h1 className={styles.title}>Como foi?</h1>
      <ErrorNotice
        message={message}
        action={
          <ButtonLink href="/hoje/" variant="outline">
            Voltar ao Hoje
          </ButtonLink>
        }
      />
    </div>
  );
}

function Form({ experiment }: { experiment: Experiment }) {
  const router = useRouter();
  const [status, setStatus] = useState<OutcomeStatus | null>(
    experiment.status === 'planejada' ? null : experiment.status,
  );
  const [happened, setHappened] = useState(experiment.happened ?? '');
  const [different, setDifferent] = useState(experiment.different ?? '');
  const [takeaway, setTakeaway] = useState(experiment.takeaway ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<OutcomeResponse | 'offline' | null>(null);

  async function send(input: OutcomeInput, after?: () => void) {
    setBusy(true);
    setError(null);
    try {
      const res = await save<OutcomeResponse>('PATCH', `/v1/experiments/${experiment.id}`, input);
      if (after) after();
      else setDone(res ?? 'offline');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  }

  if (done) return <Done result={done === 'offline' ? null : done} />;

  const lived = status === 'fiz' || status === 'fiz-parte';
  return (
    <div className={styles.full}>
      <div className={styles.top}>
        <span>{experiment.title}</span>
        <Link href="/hoje/" aria-label="Fechar" className={styles.close}>
          <Icon name="fechar" size={22} />
        </Link>
      </div>
      <fieldset className={styles.radios}>
        <legend>
          <h1 className={styles.titleBig}>Como foi?</h1>
        </legend>
        <div className={styles.list}>
          {OPTIONS.map((o) => (
            <label key={o.value} className={styles.radio}>
              <input
                type="radio"
                name="como-foi"
                value={o.value}
                checked={status === o.value}
                onChange={() => setStatus(o.value)}
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      {lived ? (
        <div className={styles.foldBody}>
          <p className={styles.small}>Se quiser, conte mais. Tudo opcional.</p>
          <TextField
            label="O que aconteceu de verdade?"
            max={LIMITS.after}
            value={happened}
            onChange={setHappened}
          />
          <TextField
            label="Foi diferente do que você esperava?"
            max={LIMITS.after}
            value={different}
            onChange={setDifferent}
          />
          <TextField
            label="O que você leva disso?"
            max={LIMITS.takeaway}
            value={takeaway}
            onChange={setTakeaway}
          />
        </div>
      ) : null}

      {status === 'nao-rolou' ? (
        <div className={styles.note}>
          <p className={styles.itemTitle}>Tudo bem. Nada se perde.</p>
          <p className={styles.soft}>Quer tentar em outro dia ou trocar por outra experiência?</p>
        </div>
      ) : null}

      {error ? <ErrorNotice message={error} /> : null}

      <div className={styles.footer}>
        {status === 'nao-rolou' ? (
          <>
            <ButtonLink href="/hoje/" block>
              Tentar outro dia
            </ButtonLink>
            <Button
              variant="text"
              block
              busy={busy}
              onClick={() =>
                void send({ status: 'nao-rolou' }, () => router.push('/experiencias/'))
              }
            >
              Trocar por outra
            </Button>
          </>
        ) : (
          <Button
            block
            busy={busy}
            disabled={!status}
            onClick={() => status && void send({ status, happened, different, takeaway })}
          >
            Salvar
          </Button>
        )}
      </div>
    </div>
  );
}

/** A reflexão fecha aqui: uma frase, marcos novos e, se quiser, um próximo passo. */
export function Done({ result }: { result: OutcomeResponse | null }) {
  const exp = result?.next ? findExperience(result.next) : undefined;
  const won = result?.milestones ?? [];
  return (
    <div className={styles.full}>
      <h1 className={styles.titleBig}>Pronto, isso já conta.</h1>
      <p className={styles.soft}>
        {result
          ? 'Ficou guardado no que você já viveu.'
          : 'Sem internet agora: ficou no aparelho e vai sozinho quando a conexão voltar.'}
      </p>
      {won.length ? (
        <ul className={styles.list} aria-label="Marcos novos">
          {won.map((m) => (
            <li key={m.key} className={styles.milestone}>
              <span className={styles.sun} aria-hidden="true" />
              {m.label}
            </li>
          ))}
        </ul>
      ) : null}
      {exp ? (
        <section aria-labelledby="proximo" className={styles.card}>
          <h2 id="proximo" className={styles.overline}>
            Próximo passo, se quiser
          </h2>
          <p className={styles.cardTitle}>
            <Link href={`/experiencias/${exp.key}/`}>{exp.title}</Link>
          </p>
          <p className={styles.small}>{metaLine(exp)}</p>
        </section>
      ) : null}
      <div className={styles.footer}>
        <ButtonLink href="/hoje/" block>
          Voltar ao Hoje
        </ButtonLink>
      </div>
    </div>
  );
}
