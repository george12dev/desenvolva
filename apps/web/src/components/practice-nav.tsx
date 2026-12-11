"use client";
/* Praticar: tudo o que você faz por conta própria, num lugar só. Esta faixa liga as cinco partes
   (Tarefas, Atenção plena, Autoestima, Laboratório e Ler), que vivem em três páginas. */
import Link from "next/link";
import { Icon } from "./ui";

export type PracticePart = "missoes" | "mindfulness" | "autoestima" | "laboratorio" | "ler";
const PARTS: { id: PracticePart; label: string; icon: string; href: string }[] = [
  { id: "missoes", label: "Tarefas", icon: "target", href: "/treinar/?tab=missoes" },
  { id: "mindfulness", label: "Atenção plena", icon: "wave", href: "/treinar/?tab=mindfulness" },
  { id: "autoestima", label: "Autoestima", icon: "pen", href: "/treinar/?tab=autoestima" },
  { id: "laboratorio", label: "Laboratório", icon: "flask", href: "/laboratorio/" },
  { id: "ler", label: "Ler", icon: "book", href: "/biblioteca/" }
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
