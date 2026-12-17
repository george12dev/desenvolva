'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Experiment, TodayResponse } from '@desenvolva/core';
import { findExperience, findGoal } from '@desenvolva/content';
import { save } from '@/lib/queue';
import { newId, useLoad } from '@/lib/useLoad';
import { Button, ButtonLink } from '@/ui/Button';
import { ErrorNotice, Skeleton } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import { Tag } from '@/ui/Tag';
import { metaLine, pillarName } from '../ciclo/labels';
import styles from '../ciclo/ciclo.module.css';

const today = () => {
  const s = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'short' })
    .format(new Date())
    .replace('.', '');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function Hoje() {
  const { state, reload } = useLoad<TodayResponse>('/v1/today');
  const [skip, setSkip] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (state.status === 'loading') {
    return (
      <div className={styles.screen}>
        <Skeleton lines={4} />
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <div className={styles.screen}>
        <h1 className={styles.title}>Hoje</h1>
        <ErrorNotice
          message={state.message}
          action={
            <Button variant="outline" onClick={() => void reload()}>
              Tentar de novo
            </Button>
          }
        />
      </div>
    );
  }

  const { pending, pendingHeadline, focusGoal, suggestions, livedCount } = state.data;
  const key = suggestions[skip];
  const exp = key ? findExperience(key) : undefined;
  const goal = focusGoal ? findGoal(focusGoal) : undefined;

  async function tryIt() {
    if (!exp) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await save<Experiment>('POST', '/v1/experiments', {
        id: newId(),
        source: 'catalogo',
        experienceKey: exp.key,
      });
      if (!saved) {
        setInfo(
          'Sem internet agora. Ficou guardado no aparelho e vai sozinho quando a conexão voltar.',
        );
        return;
      }
      setSkip(0);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.screen}>
      <div className={styles.top}>
        <span className={styles.brand}>desenvolva</span>
        <span>{today()}</span>
      </div>

      {pending ? (
        <>
          <div className={styles.stack}>
            <h1 className={styles.title}>{pendingHeadline}</h1>
            {pending.experienceKey ? (
              <p className={styles.soft}>
                Para levar: {findExperience(pending.experienceKey)?.cue}
              </p>
            ) : null}
            <div>
              <ButtonLink href={`/como-foi/?id=${pending.id}`} variant="outline">
                Contar como foi
              </ButtonLink>
            </div>
          </div>
          <div className={styles.divider} />
        </>
      ) : null}

      <section aria-labelledby="para-hoje" className={styles.stack}>
        <div className={styles.sectionHead}>
          {pending ? (
            <h2 id="para-hoje" className={styles.overline}>
              Para hoje
            </h2>
          ) : (
            <h1 id="para-hoje" className={styles.title}>
              Para hoje
            </h1>
          )}
          {goal ? <span className={styles.small}>Seu foco: {goal.label.toLowerCase()}</span> : null}
        </div>

        {exp ? (
          <article className={styles.card}>
            <Tag>{pillarName(exp.pillar)}</Tag>
            <h3 className={styles.cardTitle}>
              <Link href={`/experiencias/${exp.key}/`}>{exp.title}</Link>
            </h3>
            <p className={styles.soft}>{exp.purpose}</p>
            <p className={styles.small}>{metaLine(exp)}</p>
            {error ? <ErrorNotice message={error} /> : null}
            {info ? (
              <p className={styles.small} role="status">
                {info}
              </p>
            ) : null}
            <div className={styles.actions}>
              <Button busy={busy} onClick={() => void tryIt()}>
                Vou tentar
              </Button>
              {skip + 1 < suggestions.length ? (
                <Button variant="text" onClick={() => setSkip(skip + 1)}>
                  Escolher outra
                </Button>
              ) : (
                <ButtonLink href="/experiencias/" variant="text">
                  Ver todas
                </ButtonLink>
              )}
            </div>
          </article>
        ) : (
          <p className={styles.soft}>
            Você já combinou tudo o que havia para hoje.{' '}
            <Link href="/experiencias/">Ver experiências</Link>
          </p>
        )}
      </section>

      <Link href="/registrar/" className={styles.quiet}>
        <span className={styles.plus}>
          <Icon name="mais" size={20} />
        </span>
        <span>Registrar algo que vivi</span>
      </Link>

      {livedCount > 0 ? (
        <Link href="/voce/" className={styles.line}>
          {livedCount === 1
            ? '1 experiência vivida até aqui'
            : `${livedCount} experiências vividas até aqui`}{' '}
          <strong>· ver o que mudou</strong>
        </Link>
      ) : null}
    </div>
  );
}
