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
import { useGuide } from "./guide";
import type { MarkPlace } from "@desenvolva/shared";

/** Quatro lugares, um caminho para cada coisa. `also` = outras páginas que acendem a mesma aba. */
export const NAV: { href: string; label: string; icon: string; tour: string; marks: MarkPlace[]; also?: string[]; rpg?: boolean }[] = [
  { href: "/", label: "Hoje", icon: "home", tour: "nav-inicio", marks: ["inicio"] },
  { href: "/mapa/", label: "Mapa", icon: "map", tour: "nav-mapa", marks: [], rpg: true },
  { href: "/treinar/", label: "Praticar", icon: "target", tour: "nav-treinar", marks: ["treinar", "laboratorio"], also: ["/laboratorio/", "/biblioteca/"] },
  { href: "/jornada/", label: "Personagem", icon: "user", tour: "nav-jornada", marks: ["jornada", "mochila", "equipamento"], also: ["/evolucao/"] }
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const { state, sheet, tourOn, offline, pendingCount } = useApp();
  const norm = (p: string) => (p.endsWith("/") ? p : p + "/");
  const { on } = useMarks();
  const cur = NAV.find(n => norm(path) === n.href || n.also?.includes(norm(path)));
  // cada página "vê" o próprio sinal; a Mochila e o Equipamento são vistos na aba deles do Personagem
  const here = (norm(path) === "/laboratorio/" ? "laboratorio" : norm(path) === "/treinar/" ? "treinar" : norm(path) === "/jornada/" ? "jornada" : norm(path) === "/" ? "inicio" : null) as MarkPlace | null;
  useSeeWhile(here, true);
  const rpg = !state.profile.rpgHidden;
  const { marks: npcMarks } = useGuide();
  const npc = Object.values(npcMarks).includes("?") ? "?" : Object.values(npcMarks).length ? "!" : null;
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
        <Link className="iconbtn" href="/perfil/" aria-label="Perfil e ajustes" data-tour="profile"><Icon n="user" /></Link>
      </header>
      <nav className="nav" aria-label="Navegação principal">
        {items.map(n => { const on_ = cur?.href === n.href; const mk = n.marks.find(m => m !== here && on.has(m)); return (
          <Link key={n.href} href={n.href} className={on_ ? "on" : ""} data-tour={n.tour} aria-current={on_ ? "page" : undefined}>
            <span className="nav-ic"><Icon n={n.icon} />{mk && <Mark place={mk} />}
              {n.href === "/mapa/" && npc && !on_ && <span className={`hot-mark ${npc === "?" ? "q" : ""}`} role="img" aria-label={npc === "?" ? "recompensa para receber" : "um mentor tem algo para você"}>{npc}</span>}</span>{n.label}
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
