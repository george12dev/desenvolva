import Link from 'next/link';
import styles from '@/features/onboarding/Onboarding.module.css';

export default function Privacidade() {
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>Como cuidamos dos seus dados</h1>
      <ul className={styles.points}>
        <li>Guardamos só o necessário: seu login e o que você registra nas experiências.</li>
        <li>
          O que você escreve serve só para mostrar sua evolução. Não vendemos, não usamos para
          anúncios e nenhuma IA lê seus registros.
        </li>
        <li>Os dados ficam no Supabase (Brasil) e no Cloudflare, com conexão protegida.</li>
        <li>Nossos registros técnicos não guardam o que você escreveu.</li>
        <li>Você pode baixar ou apagar tudo a qualquer momento, em Você › Privacidade.</li>
        <li>O Desenvolva é para maiores de 18 anos e não substitui ajuda profissional.</li>
      </ul>
      <Link href="/hoje/">Voltar</Link>
    </main>
  );
}
