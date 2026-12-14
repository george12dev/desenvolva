"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useApp } from "./app-context";
import { Icon } from "./ui";
import { Onboarding } from "./sheets";
import { Tour } from "./tour";
import { LOCAL_MODE } from "@/lib/auth";
import { WindowsProvider } from "./windows";
import { useSeeWhile } from "./marks";
import { NotificationsButton } from "./notifications";
import { KitSheet } from "./kit";
import { track } from "@/lib/usage";
import type { MarkPlace } from "@desenvolva/shared";

/** Quatro lugares, um caminho para cada coisa. `also` = outras páginas que acendem a mesma aba.
    O que está esperando por você não fica mais espalhado em "!" nas abas: vai para o sino (Notificações). */
export const NAV: { href: string; label: string; icon: string; tour: string; also?: string[]; rpg?: boolean }[] = [
  { href: "/", label: "Hoje", icon: "home", tour: "nav-inicio" },
  { href: "/mapa/", label: "Trilhas", icon: "compass", tour: "nav-trilhas" }, // aparece sempre, também com o RPG discreto (docs/specs/trilhas-a-vista.md)
  { href: "/treinar/", label: "Praticar", icon: "target", tour: "nav-treinar", also: ["/laboratorio/", "/biblioteca/"] },
  { href: "/jornada/", label: "Personagem", icon: "user", tour: "nav-jornada", also: ["/evolucao/"] }
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const { state, sheet, tourOn, offline, pendingCount } = useApp();
  const norm = (p: string) => (p.endsWith("/") ? p : p + "/");
  const cur = NAV.find(n => norm(path) === n.href || n.also?.includes(norm(path)));
  // cada página "vê" o próprio sinal; a Mochila e o Equipamento são vistos na aba deles do Personagem
  const here = (norm(path) === "/laboratorio/" ? "laboratorio" : norm(path) === "/treinar/" ? "treinar" : norm(path) === "/jornada/" ? "jornada" : norm(path) === "/" ? "inicio" : null) as MarkPlace | null;
  useSeeWhile(here, true);
  const rpg = !state.profile.rpgHidden;
  const items = NAV.filter(n => rpg || !n.rpg).map(n => n.href === "/jornada/" && !rpg ? { ...n, label: "Jornada", icon: "map" } : n);

  useEffect(() => {
    if (!state.profile.onboarded) sheet(<Onboarding />);
  }, [state.profile.onboarded]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <WindowsProvider>
    <div className="app">
      <a className="skip" href="#main">Pular para o conteúdo</a>
      <header className="top">
        <Link className="brand" href="/" style={{ textDecoration: "none", color: "inherit" }}><b><Icon n="compass" /></b>DESENVOLVA</Link>
        <span className="sp" />
        {/* Kit de bolso em destaque: um toque de qualquer página (George pediu mais destaque) */}
        <button className="kitpill" data-testid="kit-top" aria-label="Kit de bolso" onClick={() => { track("topo:kit"); sheet(<KitSheet />); }}><Icon n="wave" /><span>Kit</span></button>
        <NotificationsButton here={here} />
        <Link className="iconbtn" href="/perfil/" aria-label="Perfil e ajustes" data-tour="profile"><Icon n="user" /></Link>
      </header>
      <nav className="nav" aria-label="Navegação principal">
        {items.map(n => { const on_ = cur?.href === n.href; return (
          <Link key={n.href} href={n.href} className={on_ ? "on" : ""} data-tour={n.tour} aria-current={on_ ? "page" : undefined}>
            <span className="nav-ic"><Icon n={n.icon} /></span>{n.label}
          </Link>
        ); })}
      </nav>
      <main id="main" tabIndex={-1}>
        {LOCAL_MODE && <div className="banner">Modo local: sem login real e dados só nesta máquina.</div>}
        {(offline || pendingCount > 0) && <div className="banner soft" role="status">{offline ? "Sem internet. Você pode continuar usando; " : ""}{pendingCount > 0 ? `${pendingCount} ${pendingCount === 1 ? "registro aguarda" : "registros aguardam"} envio.` : "o que fizer fica guardado aqui."}</div>}
        {children}
      </main>
      {tourOn && <Tour />}
    </div>
    </WindowsProvider>
  );
}
