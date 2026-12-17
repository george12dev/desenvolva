import type { Metadata } from "next";
import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = { title: "Termos de uso · DESENVOLVA" };

const H = ({ children }: { children: string }) => <h2 style={{ fontSize: 18 }}>{children}</h2>;

export default function Termos() {
  return (
    <PublicPage title="Termos de uso">
      <p className="sm mut">Atualizados em 17 de dezembro de 2026.</p>
      <H>O que é</H>
      <p>O DESENVOLVA é um app gratuito de desenvolvimento pessoal, com práticas inspiradas em abordagens psicológicas, para ganhar confiança, espontaneidade e liberdade para ser você. Você registra pequenos experimentos, pausas de atenção plena, leituras e reflexões, e ganha experiência por participar, nunca por sentir menos ansiedade.</p>
      <H>O que ele não é</H>
      <p>Não é terapia, não faz diagnóstico, não promete cura e não é um serviço de emergência. Ninguém acompanha seus registros. Se a ansiedade estiver limitando muito sua vida, procure um psicólogo ou psiquiatra. Em sofrimento intenso, ligue para o CVV (188) ou o SAMU (192).</p>
      <H>Quem pode usar</H>
      <p>Pessoas com 18 anos ou mais, para uso pessoal. Você cuida do acesso à sua conta (senha ou conta Google).</p>
      <H>Você no controle</H>
      <p>Toda tarefa é um convite: faça só o que fizer sentido e for seguro para você. Pode pular, trocar ou parar quando quiser. Nada se perde em dias sem prática.</p>
      <H>Seus dados</H>
      <p>Seus registros são seus. Como cuidamos deles está na <a className="link" href="/privacidade/">Política de privacidade</a>. Você pode baixar tudo e excluir a conta a qualquer momento.</p>
      <H>O serviço</H>
      <p>O app é oferecido como está, sem garantia de que vai funcionar sempre ou sem erros. Ele pode mudar, ganhar ou perder recursos. Mudanças importantes nestes termos são avisadas no app. Não use o app para nada ilegal nem para atrapalhar o serviço de outras pessoas.</p>
      <H>Contato</H>
      <p>Pelo formulário em <a className="link" href="/privacidade/">Privacidade</a> ou, dentro do app, em Perfil › Falar com o responsável.</p>
    </PublicPage>
  );
}
