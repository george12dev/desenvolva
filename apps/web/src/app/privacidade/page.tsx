import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/features/onboarding/Onboarding.module.css';

export const metadata: Metadata = { title: 'Privacidade · Desenvolva' };

/** Página pública: o que guardamos, por quê, por quanto tempo e como apagar. */
export default function Privacidade() {
  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>Como cuidamos dos seus dados</h1>

      <h2 className={styles.subtitle}>O que guardamos</h2>
      <ul className={styles.points}>
        <li>
          Do login com Google: seu nome e e-mail, guardados só no sistema de login (Supabase).
        </li>
        <li>
          No app: um número que identifica você, os objetivos escolhidos, as experiências e o que
          você escreve nelas, e os marcos.
        </li>
        <li>
          Contagens anônimas por dia (ex.: quantas experiências foram escolhidas), sem saber de
          quem.
        </li>
      </ul>

      <h2 className={styles.subtitle}>Para quê</h2>
      <ul className={styles.points}>
        <li>Só para mostrar a você o que já viveu e sugerir o próximo passo.</li>
        <li>
          Não vendemos, não usamos para anúncios, não há rastreadores e nenhuma IA lê seus
          registros.
        </li>
        <li>
          O que você escreve pode falar de emoções, o que a lei trata como dado sensível. Por isso
          pedimos seu aceite antes de guardar qualquer coisa.
        </li>
      </ul>

      <h2 className={styles.subtitle}>Onde e como</h2>
      <ul className={styles.points}>
        <li>
          Banco no Supabase (São Paulo) e servidores do Cloudflare, sempre com conexão protegida
          (HTTPS).
        </li>
        <li>
          Nossos registros técnicos guardam só a rota, o resultado e o tempo. Nunca o que você
          escreveu nem seu e-mail.
        </li>
        <li>Sem internet, o que você registra fica no seu aparelho até a conexão voltar.</li>
      </ul>

      <h2 className={styles.subtitle}>Por quanto tempo e como apagar</h2>
      <ul className={styles.points}>
        <li>
          Enquanto você tiver conta. Em Você › Privacidade e dados você baixa tudo num arquivo.
        </li>
        <li>
          Lá também dá para apagar a conta: o login e todos os registros somem na hora, sem como
          recuperar.
        </li>
      </ul>

      <h2 className={styles.subtitle}>Importante</h2>
      <ul className={styles.points}>
        <li>O Desenvolva é só para maiores de 18 anos.</li>
        <li>
          Não é terapia e não substitui ajuda profissional. Se precisar agora: CVV{' '}
          <a href="tel:188">188</a> (24 horas, de graça) ou SAMU <a href="tel:192">192</a>.
        </li>
      </ul>

      <Link href="/hoje/">Voltar</Link>
    </main>
  );
}
