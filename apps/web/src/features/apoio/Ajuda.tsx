import styles from '../ciclo/ciclo.module.css';

/** Caminho visível para ajuda profissional. Sem diagnóstico. */
export function Ajuda() {
  return (
    <aside aria-labelledby="ajuda" className={styles.note}>
      <p id="ajuda" className={styles.itemTitle}>
        Precisa de ajuda agora?
      </p>
      <p className={styles.soft}>
        O Desenvolva não substitui ajuda profissional. CVV: ligue <a href="tel:188">188</a>, 24
        horas, de graça, ou acesse <a href="https://cvv.org.br">cvv.org.br</a>. Emergência: SAMU{' '}
        <a href="tel:192">192</a>.
      </p>
    </aside>
  );
}
