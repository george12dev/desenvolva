"use client";
/* Praticar: tudo o que você faz por conta própria, num lugar só. Esta faixa liga as quatro partes
   (Tarefas, Trilhas, Atenção plena e Autoestima), que vivem em duas páginas (docs/specs/abas-novas.md).
   O Laboratório virou a aba Experimentos. */
import Link from "next/link";
import { Icon } from "./ui";

export type PracticePart = "missoes" | "mindfulness" | "autoestima" | "trilhas";
const PARTS: { id: PracticePart; label: string; icon: string; href: string }[] = [
  { id: "missoes", label: "Tarefas", icon: "target", href: "/treinar/?tab=missoes" },
  { id: "trilhas", label: "Trilhas", icon: "compass", href: "/mapa/" },
  { id: "mindfulness", label: "Atenção plena", icon: "wave", href: "/treinar/?tab=mindfulness" },
  { id: "autoestima", label: "Autoestima", icon: "pen", href: "/treinar/?tab=autoestima" }
];
const LOCAL: PracticePart[] = ["missoes", "mindfulness", "autoestima"];

/** `onLocal`: na página Praticar, as três primeiras trocam sem recarregar. */
export function PracticeNav({ current, onLocal }: { current: PracticePart; onLocal?: (p: "missoes" | "mindfulness" | "autoestima") => void }) {
  return (
    <nav className="chips practicenav" aria-label="Partes de Praticar" style={{ marginBottom: 18 }}>
      {PARTS.map(p => {
        const on = p.id === current;
        const body = <><Icon n={p.icon} />{p.label}</>;
        return onLocal && LOCAL.includes(p.id)
          ? <button key={p.id} type="button" className={`chip ${on ? "sel" : ""}`} aria-current={on ? "page" : undefined} onClick={() => onLocal(p.id as "missoes")}>{body}</button>
          : <Link key={p.id} href={p.href} className={`chip ${on ? "sel" : ""}`} aria-current={on ? "page" : undefined}>{body}</Link>;
      })}
    </nav>
  );
}

/* Você (docs/specs/abas-novas.md): Evolução, Personagem (ou Jornada, com o RPG discreto) e Perfil. */
export type YouPart = "evolucao" | "personagem" | "perfil";
export function YouNav({ current, rpgHidden }: { current: YouPart; rpgHidden: boolean }) {
  const parts: { id: YouPart; label: string; icon: string; href: string }[] = [
    { id: "evolucao", label: "Evolução", icon: "chart", href: "/evolucao/" },
    { id: "personagem", label: rpgHidden ? "Jornada" : "Personagem", icon: rpgHidden ? "map" : "user", href: "/jornada/" },
    { id: "perfil", label: "Perfil e ajustes", icon: "settings", href: "/perfil/" }
  ];
  return (
    <nav className="chips practicenav" aria-label="Partes de Você" style={{ marginBottom: 18 }}>
      {parts.map(p => <Link key={p.id} href={p.href} className={`chip ${p.id === current ? "sel" : ""}`} aria-current={p.id === current ? "page" : undefined}><Icon n={p.icon} />{p.label}</Link>)}
    </nav>
  );
}
