import type { Metadata } from "next";
import { PublicPage } from "@/components/public-page";
import { PublicContact } from "@/components/public-contact";

export const metadata: Metadata = { title: "Privacidade · DESENVOLVA" };

const H = ({ children }: { children: string }) => <h2 style={{ fontSize: 18 }}>{children}</h2>;

export default function Privacidade() {
  return (
    <PublicPage title="Política de privacidade">
      <p className="sm mut">Atualizada em 12 de dezembro de 2026.</p>

      <H>Quem é o responsável</H>
      <p>O DESENVOLVA é um projeto independente e gratuito, mantido por uma pessoa física, que é a controladora dos dados segundo a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018). Para falar com o responsável, use o formulário no fim desta página ou, já dentro do app, em <b>Perfil › Falar com o responsável</b>.</p>

      <H>O que guardamos</H>
      <ul className="stack">
        <li><b>Conta:</b> seu e-mail e, se você entrar com Google, o nome e a foto que o Google envia. Usamos só para identificar você no app.</li>
        <li><b>Dados sobre sua saúde emocional (dados sensíveis):</b> situações que você evita ou enfrenta, previsões e resultados de experimentos, pensamentos registrados, notas de ansiedade, reflexões, diário e autoavaliações. A LGPD trata isso como dado sensível.</li>
        <li><b>Seu progresso:</b> práticas, leituras, XP, conquistas e itens do jogo.</li>
        <li><b>Preferências:</b> nome de tratamento, áreas em destaque, fuso horário e, se você ligar, o horário dos lembretes.</li>
        <li><b>Seu aceite:</b> a data e a versão do texto que você aceitou.</li>
        <li><b>Mensagens de contato:</b> o que você escrever no formulário e, se quiser resposta, o e-mail.</li>
        <li><b>Erros técnicos:</b> quando algo quebra, registramos a mensagem de erro para corrigir. Não incluímos o conteúdo dos seus registros.</li>
      </ul>

      <H>Por que podemos usar (base legal)</H>
      <ul className="stack">
        <li><b>Dados sensíveis:</b> só com o seu consentimento específico e destacado (LGPD, art. 11, I), pedido no primeiro acesso, antes de qualquer registro.</li>
        <li><b>Conta, progresso e preferências:</b> para prestar o serviço que você pediu ao criar a conta (art. 7, V).</li>
        <li><b>Erros técnicos e proteção contra abuso:</b> legítimo interesse em manter o app funcionando e seguro (art. 7, IX).</li>
      </ul>

      <H>Como usamos</H>
      <p>Só para o app funcionar para você: mostrar seu progresso, sugerir o próximo passo e enviar os lembretes que você pediu. Não vendemos, não alugamos e não compartilhamos seus dados para publicidade. Não há anúncios. Ninguém além de você vê seus registros dentro do app.</p>

      <H>Contagem anônima de uso</H>
      <p>Para saber o que ajuda e o que ninguém usa, o app conta quantas vezes, por dia, cada tela e cada botão principal são abertos (por exemplo, &quot;Hoje aberto 40 vezes&quot;). Essa contagem não leva login, e-mail, identificador do aparelho, endereço IP nem o conteúdo dos seus registros: guardamos só o dia, o nome da tela e o total. Por isso não é possível saber quem fez o quê.</p>

      <H>Onde ficam e quem processa</H>
      <ul className="stack">
        <li><b>Supabase:</b> login e banco de dados, com servidores em São Paulo.</li>
        <li><b>Cloudflare:</b> hospeda o app e a API. Sua rede é mundial, então o tráfego pode passar por servidores fora do Brasil, sempre criptografado (LGPD, art. 33).</li>
        <li><b>Google:</b> se você escolher &quot;Continuar com Google&quot;, o Google confirma sua identidade. As fontes de letra do app vêm do Google Fonts, que recebe o endereço IP do aparelho ao baixá-las.</li>
        <li><b>Monitoramento de erros:</b> mensagens técnicas de erro, sem o conteúdo dos seus registros, podem ir para um serviço de monitoramento (Sentry).</li>
      </ul>
      <p>Esses serviços processam os dados em nosso nome e não os usam para outros fins. Os dados trafegam sempre por HTTPS e cada pessoa só acessa os próprios registros.</p>

      <H>Por quanto tempo</H>
      <p>Enquanto a sua conta existir. Ao excluir a conta, apagamos seus registros, suas mensagens de contato ligadas à conta e o seu login. Cópias de segurança são guardadas por até 30 dias e depois descartadas.</p>

      <H>Seus direitos</H>
      <p>Pela LGPD (art. 18), você pode confirmar se tratamos seus dados, acessá-los, corrigi-los, pedir a exclusão, saber com quem são compartilhados e retirar o consentimento. No app, em <b>Perfil</b>, você baixa todos os seus dados (Exportar JSON), corrige nome e preferências e exclui a conta (o que também retira o consentimento). Para qualquer outro pedido, use o formulário abaixo: respondemos em até 15 dias. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>

      <H>Idade</H>
      <p>O DESENVOLVA é para pessoas com 18 anos ou mais.</p>

      <H>Importante</H>
      <p>O DESENVOLVA é uma ferramenta de prática e reflexão e não substitui acompanhamento profissional. Em sofrimento intenso, ligue para o CVV (188, grátis, 24 horas) ou o SAMU (192).</p>

      <H>Falar com o responsável</H>
      <PublicContact />
    </PublicPage>
  );
}
