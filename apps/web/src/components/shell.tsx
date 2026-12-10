"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useApp } from "./app-context";
import { Icon } from "./ui";
import { Onboarding } from "./sheets";
import { Tour } from "./tour";
import { LOCAL_MODE } from "@/lib/auth";

export const NAV = [
  { href: "/", label: "Início", icon: "home", tour: "nav-inicio" },
  { href: "/jornada/", label: "Jornada", icon: "map", tour: "nav-jornada" },
  { href: "/treinar/", label: "Treinar", icon: "target", tour: "nav-treinar" },
  { href: "/laboratorio/", label: "Laboratório", icon: "flask", tour: "nav-laboratorio" },
  { href: "/biblioteca/", label: "Biblioteca", icon: "book", tour: "nav-biblioteca" },
  { href: "/evolucao/", label: "Evolução", icon: "chart", tour: "nav-evolucao" }
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const { state, sheet, tourOn } = useApp();
  const norm = (p: string) => (p.endsWith("/") ? p : p + "/");

  useEffect(() => {
    if (!state.profile.onboarded) sheet(<Onboarding />);
  }, [state.profile.onboarded]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="app">
      <header className="top">
        <Link className="brand" href="/" style={{ textDecoration: "none", color: "inherit" }}><b><Icon n="compass" /></b>DESENVOLVA</Link>
        <span className="sp" />
        {state.profile.isAdmin && <Link className="iconbtn" href="/admin/" aria-label="Administração de conteúdo"><Icon n="settings" /></Link>}
        <Link className="iconbtn" href="/perfil/" aria-label="Perfil e ajustes" data-tour="profile"><Icon n="user" /></Link>
      </header>
      <nav className="nav" aria-label="Navegação principal">
        {NAV.map(n => (
          <Link key={n.href} href={n.href} className={norm(path) === n.href ? "on" : ""} data-tour={n.tour} aria-current={norm(path) === n.href ? "page" : undefined}>
            <Icon n={n.icon} />{n.label}
          </Link>
        ))}
      </nav>
      <main id="main">
        {LOCAL_MODE && <div className="banner">Modo local: sem login real e dados só nesta máquina.</div>}
        {children}
      </main>
      {tourOn && <Tour />}
    </div>
  );
}
