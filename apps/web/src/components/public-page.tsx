/* Moldura das páginas públicas (Sobre e Privacidade), abertas sem login. */
import type { ReactNode } from "react";
import { Icon } from "@/components/ui";

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";

export function PublicPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="auth"><article className="card stack" style={{ width: "min(680px, 100%)" }}>
      <a className="brand" href="/sobre/" style={{ textDecoration: "none", color: "inherit" }}><b><Icon n="compass" /></b>DESENVOLVA</a>
      <h1 style={{ fontSize: 26 }}>{title}</h1>
      {children}
      <nav className="row wrap between sm" aria-label="Páginas">
        <a className="link" href="/entrar/">Entrar</a>
        <a className="link" href="/sobre/">Sobre</a>
        <a className="link" href="/privacidade/">Privacidade</a>
      </nav>
    </article></main>
  );
}
