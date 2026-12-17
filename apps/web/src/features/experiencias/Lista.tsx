'use client';

import Link from 'next/link';
import { PILLARS, PILLAR_NAMES } from '@desenvolva/core';
import { EXPERIENCES, type Experience } from '@desenvolva/content';
import { useCurrentMe } from '@/features/conta/Gate';
import { ButtonLink } from '@/ui/Button';
import { Icon } from '@/ui/icons';
import { levelName } from '../ciclo/labels';
import styles from '../ciclo/ciclo.module.css';

/** Catálogo por pilar, com as experiências dos seus objetivos primeiro. */
export function Lista() {
  const { goals } = useCurrentMe();
  const mine = (e: Experience) => e.goals.some((g) => goals.includes(g));
  const pillars = [...PILLARS].sort(
    (a, b) =>
      EXPERIENCES.filter((e) => e.pillar === b && mine(e)).length -
      EXPERIENCES.filter((e) => e.pillar === a && mine(e)).length,
  );

  return (
    <div className={styles.screen}>
      <div className={styles.stack}>
        <h1 className={styles.title}>Experiências</h1>
        <p className={styles.soft}>
          Pequenas experiências para a vida real. Nada é bloqueado: escolha a do seu tamanho.
        </p>
      </div>
      <div>
        <ButtonLink href="/experiencias/nova/" variant="outline">
          Criar a minha
        </ButtonLink>
      </div>
      {pillars.map((p) => {
        const items = EXPERIENCES.filter((e) => e.pillar === p).sort(
          (a, b) => Number(mine(b)) - Number(mine(a)),
        );
        return (
          <section key={p} aria-labelledby={`pilar-${p}`} className={styles.stack}>
            <h2 id={`pilar-${p}`} className={styles.overline}>
              {PILLAR_NAMES[p]}
            </h2>
            <ul className={styles.list}>
              {items.map((e) => (
                <li key={e.key}>
                  <Link href={`/experiencias/${e.key}/`} className={styles.item}>
                    <span className={styles.itemText}>
                      <span className={styles.itemTitle}>{e.title}</span>
                      <span className={styles.small}>
                        {levelName(e.level)} · {e.duration}
                        {mine(e) ? ' · para você' : ''}
                      </span>
                    </span>
                    <span className={styles.chev}>
                      <Icon name="seta" size={20} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
