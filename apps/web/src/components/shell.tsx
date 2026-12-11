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
import { Mark, useMarks, useSeeWhile } from "./marks";
import type { MarkPlace } from "@desenvolva/shared";

export const NAV: { href: string; label: string; icon: string; tour: string; mark?: MarkPlace }[] = [
  { href: "/", label: "Início", icon: "home", tour: "nav-inicio", mark: "inicio" },
  { href: "/treinar/", label: "Treinar", icon: "target", tour: "nav-treinar", mark: "treinar" },
  { href: "/laboratorio/", label: "Laboratório", icon: "flask", tour: "nav-laboratorio", mark: "laboratorio" },
  { href: "/jornada/", label: "Jornada", icon: "map", tour: "nav-jornada", mark: "jornada" },
  { href: "/biblioteca/", label: "Biblioteca", icon: "book", tour: "nav-biblioteca" }
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const { state, sheet, tourOn, offline, pendingCount } = useApp();
  const norm = (p: string) => (p.endsWith("/") ? p : p + "/");
  const { on } = useMarks();
  const here = NAV.find(n => norm(path) === n.href)?.mark ?? null;
  useSeeWhile(here, true);

  useEffect(() => {
    if (!state.profile.onboarded) sheet(<Onboarding />);
  }, [state.profile.onboarded]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <WindowsProvider enabled={!state.profile.rpgHidden}>
    <div className={`app ${state.profile.rpgHidden ? "" : "has-hotbar"}`}>
      <a className="skip" href="#main">Pular para o conteúdo</a>
      <header className="top">
        <Link className="brand" href="/" style={{ textDecoration: "none", color: "inherit" }}><b><Icon n="compass" /></b>DESENVOLVA</Link>
        <span className="sp" />
        <Link className="iconbtn" href="/perfil/" aria-label="Perfil e ajustes" data-tour="profile"><Icon n="user" /></Link>
      </header>
      <nav className="nav" aria-label="Navegação principal">
        {NAV.map(n => (
          <Link key={n.href} href={n.href} className={norm(path) === n.href ? "on" : ""} data-tour={n.tour} aria-current={norm(path) === n.href ? "page" : undefined}>
            <span className="nav-ic"><Icon n={n.icon} />{n.mark && n.mark !== here && on.has(n.mark) && <Mark place={n.mark} />}</span>{n.label}
          </Link>
        ))}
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
