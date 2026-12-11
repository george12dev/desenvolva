/* Sinalizadores das abas e janelas: um "!" discreto onde há algo para você fazer.

   Regras (uma por lugar, sem contagem e sem cobrança):
   - Início: a meta de hoje ainda não começou (nada feito hoje e você não escolheu parar).
   - Treinar: há missão "em andamento".
   - Laboratório: há experimento planejado esperando o resultado.
   - Jornada: você já pode escolher a classe (ou a segunda classe).
   - Mochila: chegou item ou carta novos.
   - Equipar: há item seu que cabe num espaço vazio.
   - Habilidades: há habilidade pronta para desbloquear com pontos livres.
   - Mapa: o "!" ou "?" dos mentores (regras em guide.ts).
   Biblioteca, Bestiário, Missões e Perfil não têm regra: nada lá fica esperando por você.

   Cada regra devolve a lista do que está pendente (texto vazio = nada). O app guarda o que você já viu
   quando abre o lugar; o sinal some e só volta com algo novo (um item novo, um ponto a mais...).
   Assim nada fica piscando o dia inteiro. Início é exceção: some quando o dia começa, não ao ver. */
import { dayKey } from "./rules";
import { dayPlan } from "./day-plan";
import { practicedToday } from "./next-step";
import { charInfo } from "./rpg";
import { skillTree } from "./rpg-skills";
import { EQUIP_SLOTS, ITEM_BY_ID } from "./rpg-items";
import type { Content, UserState } from "./types";

export type MarkPlace = "inicio" | "treinar" | "laboratorio" | "jornada" | "mochila" | "equipamento" | "habilidades";
/** Lugares onde o sinal some ao abrir (os outros somem quando a coisa é feita). */
export const MARK_SEEN_CLEARS: MarkPlace[] = ["treinar", "laboratorio", "jornada", "mochila", "equipamento", "habilidades"];
/** Frase curta para leitores de tela e dica ao passar o mouse. */
export const MARK_LABEL: Record<MarkPlace, string> = {
  inicio: "a meta de hoje está esperando",
  treinar: "há missão em andamento",
  laboratorio: "há experimento esperando o resultado",
  jornada: "você já pode escolher a classe",
  mochila: "tem coisa nova na mochila",
  equipamento: "tem item para equipar",
  habilidades: "tem habilidade para desbloquear"
};

const sorted = (xs: string[]) => [...xs].sort().join(",");

/** Assinaturas do que está pendente em cada lugar. `rested` = escolheu "parar por hoje". */
export function placeMarks(s: UserState, content: Content, opts: { now?: number; rested?: boolean } = {}): Record<MarkPlace, string> {
  const now = opts.now ?? Date.now();
  const rpg = !s.profile.rpgHidden;
  const out: Record<MarkPlace, string> = { inicio: "", treinar: "", laboratorio: "", jornada: "", mochila: "", equipamento: "", habilidades: "" };

  const plan = dayPlan(s, content, now);
  if (plan.length && !opts.rested && !plan.some(x => x.done) && practicedToday(s, now) === 0) out.inicio = dayKey(now, s.profile.timezone);

  out.treinar = sorted(s.quests.filter(q => q.status === "active").map(q => q.activityId));
  out.laboratorio = sorted(s.experiments.filter(e => e.status === "planejado").map(e => e.id));
  if (!rpg) return out;

  const c = charInfo(s, now);
  if (c.canAdvance) out.jornada = `${c.cls.id}`;

  const items = Object.keys(s.rpg.items).filter(id => ITEM_BY_ID[id]);
  out.mochila = sorted([...items, ...Object.keys(s.rpg.cards).map(m => `carta:${m}`)]);

  const equipped = new Set(Object.values(s.rpg.equipment));
  const free = (slot: string) => EQUIP_SLOTS.some(e => e.slot === slot && !s.rpg.equipment[e.id]);
  out.equipamento = sorted(items.filter(id => !equipped.has(id) && free(ITEM_BY_ID[id].slot)));

  const buy = skillTree(s, s.rpg.skills, c.pointsFree).filter(v => v.canBuy).map(v => v.skill.id);
  if (buy.length) out.habilidades = sorted([`pontos:${c.pointsFree}`, ...buy]);
  return out;
}

/** O que mostrar agora: pendente e ainda não visto (ou, no Início, ainda não começado). */
export function visibleMarks(sigs: Record<MarkPlace, string>, seen: Partial<Record<MarkPlace, string>>): MarkPlace[] {
  return (Object.keys(sigs) as MarkPlace[]).filter(p => {
    const sig = sigs[p];
    if (!sig) return false;
    if (!MARK_SEEN_CLEARS.includes(p)) return true;
    // só avisa do que é novo: o que já estava lá quando você olhou não conta de novo
    const old = new Set((seen[p] ?? "").split(","));
    return sig.split(",").some(x => !old.has(x));
  });
}

/** Junta o que acabou de ser visto ao que já tinha sido visto. */
export const markSeen = (prev: string | undefined, sig: string) => sorted([...new Set([...(prev ? prev.split(",") : []), ...(sig ? sig.split(",") : [])])]);
