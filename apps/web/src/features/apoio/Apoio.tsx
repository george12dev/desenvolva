import Link from 'next/link';
import { MOMENTS } from '@desenvolva/content';
import { Icon } from '@/ui/icons';
import { Ajuda } from './Ajuda';
import styles from '../ciclo/ciclo.module.css';

export function Apoio() {
  return (
    <div className={styles.screen}>
      <div className={styles.stack}>
        <h1 className={styles.title}>O que está acontecendo agora?</h1>
        <p className={styles.soft}>Cada um abre uma ferramenta de 1 a 2 minutos.</p>
      </div>
      <ul className={styles.list} aria-label="Momentos">
        {MOMENTS.map((m) => (
          <li key={m.key}>
            <Link href={`/apoio/${m.key}/`} className={styles.rowLink}>
              <span>{m.label}</span>
              <span className={styles.chev}>
                <Icon name="seta" size={20} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Ajuda />
    </div>
  );
}
