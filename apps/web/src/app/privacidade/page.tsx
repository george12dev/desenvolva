import type { Metadata } from "next";
import { CONTACT_EMAIL, PublicPage } from "@/components/public-page";

export const metadata: Metadata = { title: "Privacidade · DESENVOLVA" };

export default function Privacidade() {
  return (
    <PublicPage title="Política de privacidade">
      <p className="sm mut">Atualizada em 10 de dezembro de 2026.</p>

      <h2 style={{ fontSize: 18 }}>O que guardamos</h2>
      <ul className="stack">
        <li><b>Conta:</b> seu e-mail e, se você entrar com Google, o nome e a foto que o Google envia. Usamos só para identificar você no app.</li>
        <li><b>Seu progresso:</b> práticas, experimentos, reflexões, anotações e notas que você registra, além do XP e das conquistas.</li>
        <li><b>Preferências:</b> fuso horário e, se você ligar, o horário dos lembretes.</li>
        <li><b>Erros técnicos:</b> quando algo quebra, registramos a mensagem de erro para corrigir. Não incluímos o conteúdo das suas anotações.</li>
      </ul>

      <h2 style={{ fontSize: 18 }}>Como usamos</h2>
      <p>Só para o app funcionar: mostrar seu progresso, sugerir o próximo passo e enviar os lembretes que você pediu. Não vendemos, não alugamos e não compartilhamos seus dados para publicidade. Não há anúncios nem rastreamento de terceiros.</p>

      <h2 style={{ fontSize: 18 }}>Onde ficam</h2>
      <p>O login e o banco de dados ficam no <b>Supabase</b> (servidores em São Paulo). O app e a API rodam na <b>Cloudflare</b>. Esses serviços processam os dados em nosso nome e não os usam para outros fins. Os dados trafegam sempre criptografados (HTTPS) e cada pessoa só acessa os próprios registros.</p>

      <h2 style={{ fontSize: 18 }}>Seus direitos</h2>
      <p>Em <b>Perfil</b>, você pode baixar todos os seus dados (Exportar JSON) e excluir a conta. A exclusão apaga seus registros e o seu login. Cópias de segurança são guardadas por até 30 dias e depois descartadas.</p>

      <h2 style={{ fontSize: 18 }}>Importante</h2>
      <p>O DESENVOLVA é uma ferramenta de prática e reflexão e não substitui acompanhamento profissional. Em sofrimento intenso, ligue para o CVV (188) ou o SAMU (192).</p>

      {CONTACT_EMAIL && <><h2 style={{ fontSize: 18 }}>Contato</h2><p>Dúvidas ou pedidos sobre seus dados: <a className="link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p></>}
    </PublicPage>
  );
}
