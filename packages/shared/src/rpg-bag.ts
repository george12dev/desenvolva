/* Mochila: o inventário do personagem, em quatro abas (Usáveis, Equipamento, Cartas, Diversos).
   - Tudo aqui é calculado a partir do que você já registrou. Nada é sorteado, comprado ou gasto.
   - Usáveis são pergaminhos das habilidades desbloqueadas: abrem a prática e nunca acabam.
   - Diversos são lembranças que caem SEMPRE de uma prática real (um experimento concluído = um Fragmento de Coragem).
     A quantidade é o número de registros; tocar mostra de onde cada uma veio.
   - Nenhum item da mochila dá bônus de XP. */
import { MONSTERS, type Monster } from "./rpg-monsters";
import { SKILLS, type RpgSkill } from "./rpg-skills";
import type { RpgState } from "./rpg";
import type { UserState } from "./types";

export type DropShape = "leaf" | "print" | "shard" | "stone" | "drop" | "seed" | "page" | "relic";

export interface Drop {
  id: string; name: string; desc: string;
  /** "Cai sempre que você…" */
  from: string;
  color: string; shape: DropShape;
  /** Monstro de origem (lembranças do bestiário). */
  monsterId?: string;
}

/** Um registro que originou uma lembrança. ref aponta para o registro (id da prática, do livro, etc.). */
export interface DropRecord { ts: number; ref: string; text: string }

export const PRACTICE_DROPS: Drop[] = [
  { id: "folha", name: "Folha Serena", shape: "leaf", color: "#8fc77a", from: "terminar uma prática de mindfulness", desc: "Caiu de uma árvore que não tem pressa." },
  { id: "pegada", name: "Pegada de Viajante", shape: "print", color: "#c99a5b", from: "concluir uma missão", desc: "Marca de um passo dado no mundo real." },
  { id: "fragmento", name: "Fragmento de Coragem", shape: "shard", color: "#f0a36b", from: "concluir um experimento", desc: "Um pedaço da previsão que você foi testar." },
  { id: "pedra", name: "Pedra do Degrau", shape: "stone", color: "#9aa3b8", from: "enfrentar um degrau de um chefe", desc: "Cada pedra é um degrau que você subiu." },
  { id: "gota", name: "Gota de Tinta", shape: "drop", color: "#7aa2f7", from: "escrever no diário", desc: "Tinta de algo que você escreveu para si." },
  { id: "semente", name: "Semente de Valor", shape: "seed", color: "#e0a3b8", from: "anotar algo no Inventário de Valor", desc: "Uma qualidade sua, plantada no papel." },
  { id: "pagina", name: "Página Virada", shape: "page", color: "#e7d3a1", from: "registrar uma leitura", desc: "Uma ideia que passou pelos seus olhos." }
];

export const monsterDrop = (m: Monster): Drop =>
  ({ id: `m-${m.id}`, name: m.drop.name, desc: m.drop.desc, shape: "relic", color: m.look.body, monsterId: m.id, from: `vencer o ${m.name}` });

export const DROPS: Drop[] = [...PRACTICE_DROPS, ...MONSTERS.map(monsterDrop)];
export const DROP_BY_ID: Record<string, Drop> = Object.fromEntries(DROPS.map(d => [d.id, d]));

type BagState = Pick<UserState, "completions" | "mindfulness" | "experiments" | "journal" | "inventory" | "readingLogs"> & { rpg: Pick<RpgState, "thoughts" | "bosses"> };

function records(s: BagState, d: Drop): DropRecord[] {
  if (d.monsterId) return s.rpg.thoughts.filter(t => t.monsterId === d.monsterId).map(t => ({ ts: t.ts, ref: t.id, text: t.response }));
  switch (d.id) {
    case "folha": return s.mindfulness.map(m => ({ ts: m.ts, ref: m.practiceId, text: m.note }));
    case "pegada": return s.completions.map(c => ({ ts: c.ts, ref: c.activityId, text: c.note }));
    case "fragmento": return s.experiments.filter(e => e.status === "concluido").map(e => ({ ts: e.doneTs ?? e.ts, ref: e.id, text: e.learning || e.situation }));
    case "pedra": return s.rpg.bosses.flatMap(b => b.steps.filter(x => x.doneTs).map(x => ({ ts: x.doneTs!, ref: b.id, text: x.text })));
    case "gota": return s.journal.map(j => ({ ts: j.ts, ref: j.id, text: j.prompt || "" }));
    case "semente": return s.inventory.map(i => ({ ts: i.ts, ref: i.id, text: i.text }));
    case "pagina": return s.readingLogs.map(l => ({ ts: l.ts, ref: l.bookId, text: "" }));
    default: return [];
  }
}

/** Aba Diversos: só as lembranças que você já tem, mais recentes primeiro. */
export function bagDrops(s: BagState): { drop: Drop; qty: number; records: DropRecord[] }[] {
  return DROPS.map(drop => {
    const recs = records(s, drop).sort((a, b) => b.ts - a.ts);
    return { drop, qty: recs.length, records: recs };
  }).filter(x => x.qty > 0);
}

/** Aba Usáveis: um pergaminho por habilidade desbloqueada. Nunca acaba. */
export function bagScrolls(skills: Record<string, number>): RpgSkill[] {
  return SKILLS.filter(sk => (skills[sk.id] ?? 0) > 0);
}
