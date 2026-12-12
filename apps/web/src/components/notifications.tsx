"use client";
/* Notificações: um sino no topo com UMA lista do que está esperando por você, no lugar dos "!" espalhados
   pelas abas. Cada linha diz o quê e leva até lá. Sem número, sem vermelho e sem cobrança: o sino só ganha
   um pontinho quando há algo, e cada linha some quando você abre o lugar (ou faz a coisa).
   As regras do que conta continuam em packages/shared/src/marks.ts (e as dos mentores em guide.ts). */
import Link from "next/link";
import { MENTOR_BY_ID, type MarkPlace } from "@desenvolva/shared";
import { useApp } from "./app-context";
import { useMarks } from "./marks";
import { useGuide } from "./guide";
import { useReminder } from "./reminders";
import { Icon } from "./ui";

export interface Notice { id: string; icon: string; text: string; sub: string; href: string }

const PLACE: Record<MarkPlace, Omit<Notice, "id">> = {
  inicio: { icon: "home", text: "A meta de hoje está esperando", sub: "Hoje", href: "/" },
  treinar: { icon: "target", text: "Você tem missão em andamento", sub: "Praticar", href: "/treinar/" },
  laboratorio: { icon: "flask", text: "Um experimento espera o resultado", sub: "Praticar › Laboratório", href: "/laboratorio/" },
  jornada: { icon: "spark", text: "Você já pode escolher sua classe", sub: "Personagem", href: "/jornada/" },
  mochila: { icon: "bag", text: "Chegou coisa nova na mochila", sub: "Personagem › Mochila", href: "/jornada/?tab=mochila" },
  equipamento: { icon: "bag", text: "Tem item para equipar", sub: "Personagem › Mochila", href: "/jornada/?tab=mochila" }
};
const ORDER: MarkPlace[] = ["inicio", "jornada", "treinar", "laboratorio", "equipamento", "mochila"];

/** O que está esperando agora. `here` = o lugar aberto agora, que não precisa de aviso. */
export function useNotices(here: MarkPlace | null): Notice[] {
  const { on } = useMarks();
  const { marks } = useGuide();
  const out: Notice[] = [];
  // mentores primeiro: são a "missão" do jogo, e quem tem recompensa vem antes
  for (const [id, m] of Object.entries(marks).sort((a, b) => (a[1] === "?" ? -1 : 0) - (b[1] === "?" ? -1 : 0))) {
    const npc = MENTOR_BY_ID[id];
    if (!npc) continue;
    out.push({ id: `npc:${id}`, icon: m === "?" ? "trophy" : "map", text: m === "?" ? `${npc.name} tem uma recompensa para você` : `${npc.name} quer falar com você`, sub: "Mapa", href: "/mapa/" });
  }
  const seenHref = new Set<string>();
  for (const p of ORDER) {
    if (!on.has(p) || p === here) continue;
    const n = PLACE[p];
    // Mochila e Equipar levam ao mesmo lugar: uma linha basta
    if (seenHref.has(n.href)) continue;
    seenHref.add(n.href);
    out.push({ id: p, ...n });
  }
  return out;
}

/** A lista (janela que abre pelo sino). */
export function NotificationsSheet({ here }: { here: MarkPlace | null }) {
  const { closeSheet } = useApp();
  const list = useNotices(here);
  const { r } = useReminder();
  return (
    <>
      <h2>Notificações</h2>
      <p className="mut sm" style={{ margin: "6px 0 12px" }}>O que está esperando por você. Nada aqui é obrigatório.</p>
      {list.length ? <div className="list" data-testid="notices">{list.map(n => (
        <Link key={n.id} className="li" href={n.href} onClick={closeSheet}>
          <span className="ic" style={{ color: "var(--gold2)" }}><Icon n={n.icon} /></span>
          <div className="tx"><b>{n.text}</b><span>{n.sub}</span></div><Icon n="arrow" />
        </Link>
      ))}</div> : <p className="sm" data-testid="notices-empty"><Icon n="check" /> Nada esperando agora. Tudo em dia.</p>}
      <div className="card flat row between" style={{ marginTop: 16, alignItems: "center", gap: 10 }}>
        <div className="tx"><b className="sm">Lembrete no celular</b><p className="xs mut">{r.enabled ? `Ligado: ${r.time}${r.time2 ? ` e ${r.time2}` : ""}, só se faltar algo da meta.` : "Desligado. Pode avisar fora do app, até 2 vezes por dia."}</p></div>
        <Link className="btn sm" href="/perfil/#lembretes" onClick={closeSheet}>{r.enabled ? "Ajustar" : "Ligar"}</Link>
      </div>
    </>
  );
}

/** O sino do topo: um pontinho quando há algo esperando. */
export function NotificationsButton({ here }: { here: MarkPlace | null }) {
  const { sheet } = useApp();
  const n = useNotices(here).length;
  return (
    <button type="button" className="iconbtn bell" onClick={() => sheet(<NotificationsSheet here={here} />)} aria-label={n ? "Notificações: há algo esperando por você" : "Notificações"} data-tour="notices">
      <Icon n="bell" />{n > 0 && <span className="bell-dot" aria-hidden />}
    </button>
  );
}
