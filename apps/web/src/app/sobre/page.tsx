import type { Metadata } from "next";
import { PublicPage } from "@/components/public-page";

export const metadata: Metadata = { title: "Sobre · DESENVOLVA" };

export default function Sobre() {
  return (
    <PublicPage title="Menos preocupação. Mais vida.">
      <p>O DESENVOLVA é um app gratuito de desenvolvimento pessoal para quem quer se preocupar menos com o olhar dos outros e participar mais da própria vida. Ele trabalha três pilares: liberdade para ser você, confiança e espontaneidade, e uma relação melhor consigo mesmo. O centro são pequenos experimentos na vida real; práticas de atenção plena, lições curtas e anotações servem de apoio.</p>
      <p>Você ganha experiência por participar, experimentar e refletir, nunca por sentir menos ansiedade. Nada é perdido em dias sem prática, e não existe sequência obrigatória.</p>
      <p>Funciona no navegador e pode ser instalado no celular como aplicativo. Você entra com sua conta Google ou com e-mail e senha.</p>
      <p className="note">O DESENVOLVA não substitui psicoterapia, não faz diagnóstico e não promete cura. Em sofrimento intenso, procure o CVV (ligue 188, grátis, 24 horas) ou o SAMU (192).</p>
      <p><a className="btn pri" href="/entrar/">Começar</a></p>
    </PublicPage>
  );
}
