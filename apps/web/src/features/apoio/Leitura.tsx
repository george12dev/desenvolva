import Link from 'next/link';
import { READINGS, findExperience, findReading } from '@desenvolva/content';
import { Icon } from '@/ui/icons';
import styles from '../ciclo/ciclo.module.css';

export function Biblioteca() {
  return (
    <div className={styles.screen}>
      <Link href="/voce/" className={styles.back}>
        <Icon name="voltar" size={20} />
        <span>Você</span>
      </Link>
      <div className={styles.stack}>
        <h1 className={styles.title}>Biblioteca</h1>
        <p className={styles.soft}>Seis textos curtos para entender o porquê das experiências.</p>
      </div>
      <ul className={styles.list}>
        {READINGS.map((r) => (
          <li key={r.key}>
            <Link href={`/voce/biblioteca/${r.key}/`} className={styles.item}>
              <span className={styles.itemText}>
                <span className={styles.itemTitle}>{r.title}</span>
                <span className={styles.small}>{r.duration}</span>
              </span>
              <span className={styles.chev}>
                <Icon name="seta" size={20} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Um texto curto, sempre com um caminho de volta para a prática. */
export function Leitura({ readingKey }: { readingKey: string }) {
  const r = findReading(readingKey);
  if (!r) return null;
  const related = r.experiences.map(findExperience).filter((e) => e !== undefined);
  return (
    <div className={styles.screen}>
      <Link href="/voce/biblioteca/" className={styles.back}>
        <Icon name="voltar" size={20} />
        <span>Biblioteca</span>
      </Link>
      <article className={styles.stack}>
        <p className={styles.small}>{r.duration}</p>
        <h1 className={styles.title}>{r.title}</h1>
        {r.paragraphs.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </article>
      {related.length ? (
        <section aria-labelledby="praticar" className={styles.stack}>
          <h2 id="praticar" className={styles.overline}>
            Para experimentar
          </h2>
          <ul className={styles.list}>
            {related.map((e) => (
              <li key={e.key}>
                <Link href={`/experiencias/${e.key}/`} className={styles.item}>
                  <span className={styles.itemTitle}>{e.title}</span>
                  <span className={styles.chev}>
                    <Icon name="seta" size={20} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
