'use client';

import Link from 'next/link';
import { PILLARS, PILLAR_NAMES, type ProgressResponse } from '@desenvolva/core';
import { useLoad } from '@/lib/useLoad';
import { Button, ButtonLink } from '@/ui/Button';
import { ErrorNotice, Skeleton } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import styles from '../ciclo/ciclo.module.css';

const vividas = (n: number) => (n === 1 ? '1 experiência vivida' : `${n} experiências vividas`);

/** "O que já mudou?": só o que a pessoa fez. Sem gráfico, sem nota, sem sequência. */
export function Voce() {
  const { state, reload } = useLoad<ProgressResponse>('/v1/progress');

  return (
    <div className={styles.screen}>
      <h1 className={styles.title}>O que você já viveu</h1>
      {state.status === 'loading' ? <Skeleton lines={4} /> : null}
      {state.status === 'error' ? (
        <ErrorNotice
          message={state.message}
          action={
            <Button variant="outline" onClick={() => void reload()}>
              Tentar de novo
            </Button>
          }
        />
      ) : null}
      {state.status === 'ready' ? <Progress data={state.data} /> : null}

      <nav aria-label="Mais em Você" className={styles.list}>
        <RowLink href="/voce/historico/">Histórico</RowLink>
        <RowLink href="/voce/biblioteca/">Biblioteca</RowLink>
        <RowLink href="/voce/objetivos/">Seus objetivos</RowLink>
        <RowLink href="/voce/privacidade/">Privacidade e dados</RowLink>
      </nav>
    </div>
  );
}

function Progress({ data }: { data: ProgressResponse }) {
  if (data.livedCount === 0 && data.milestones.length === 0) {
    return (
      <div className={styles.note}>
        <p className={styles.itemTitle}>Aqui vai aparecer o que você viver.</p>
        <p className={styles.soft}>Comece por algo leve. Um minuto já conta.</p>
        <div>
          <ButtonLink href="/experiencias/" variant="outline">
            Ver experiências
          </ButtonLink>
        </div>
      </div>
    );
  }
  return (
    <>
      <section aria-labelledby="vivido" className={styles.stack}>
        <h2 id="vivido" className={styles.overline}>
          {vividas(data.livedCount)}
        </h2>
        <ul className={styles.list}>
          {PILLARS.map((p) => (
            <li key={p} className={styles.item}>
              <span className={styles.itemText}>
                <span className={styles.itemTitle}>{PILLAR_NAMES[p]}</span>
                <span className={styles.small}>
                  {data.byPillar[p] === 0 ? 'Ainda nada por aqui' : vividas(data.byPillar[p])}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {data.milestones.length ? (
        <section aria-labelledby="marcos" className={styles.stack}>
          <h2 id="marcos" className={styles.overline}>
            Marcos
          </h2>
          <ul className={styles.list}>
            {data.milestones.map((m) => (
              <li key={m.key} className={styles.milestone}>
                <span className={styles.sun} aria-hidden="true" />
                {m.label}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {data.takeaways.length ? (
        <section aria-labelledby="aprendi" className={styles.stack}>
          <h2 id="aprendi" className={styles.overline}>
            O que você anotou
          </h2>
          {data.takeaways.map((t) => (
            <figure key={t.id} className={styles.quote}>
              <blockquote style={{ margin: 0 }}>{t.text}</blockquote>
              <figcaption className={styles.small}>{t.title}</figcaption>
            </figure>
          ))}
        </section>
      ) : null}
    </>
  );
}

function RowLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={styles.rowLink}>
      <span>{children}</span>
      <span className={styles.chev}>
        <Icon name="seta" size={20} />
      </span>
    </Link>
  );
}
