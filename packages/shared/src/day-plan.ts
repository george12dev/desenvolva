/* "Seu dia": um checklist curto e estável para o Início, montado pelo mesmo motor do próximo passo.
   Três itens de tipos diferentes (uma missão, uma pausa de atenção plena e a ideia do dia). Nenhum é
   obrigatório: um item feito já conta, e parar por hoje vale o mesmo que fazer tudo.

   Estabilidade: a lista é calculada sobre o histórico de ANTES de hoje, então não muda enquanto você
   marca os itens. Só "outra sugestão" troca a missão. Os itens se marcam sozinhos a partir do que
   você registrou hoje: nada aqui dá ou tira XP. */
import { dayKey } from "./rules";
import { pickNextStep, rankNextSteps, type NextStep } from "./next-step";
import { trailDay } from "./trails";
import { TRAILS } from "./trilhas";
import type { Content, UserState } from "./types";

export type DayItemKind = "mission" | "trail" | "mind" | "idea";
export interface DayItem {
  kind: DayItemKind;
  /** missão: o passo sugerido; pausa: id da prática; ideia: id da lição ou do conceito estoico. */
  step?: NextStep;
  id: string;
  title: string;
  idea?: "lesson" | "stoic";
  /** passo da trilha ativa: id da trilha e índice do passo */
  trail?: { id: string; name: string; step: number };
  done: boolean;
}

/** Número do dia (dias desde 1970) no fuso da pessoa; o mesmo usado para a ideia do dia. */
export const dayNumber = (now: number, tz?: string) => Math.floor(Date.parse(dayKey(now, tz)) / 864e5);

/** Ideia do dia: alterna lição e conceito estoico, um por dia. */
export function ideaOfDay(content: Content, dayN: number): { id: string; title: string; type: "lesson" | "stoic" } | null {
  const st = content.stoic.length > 0 && dayN % 2 === 1;
  if (st) { const x = content.stoic[dayN % content.stoic.length]; return { id: x.id, title: x.concept, type: "stoic" }; }
  if (!content.lessons.length) return null;
  const l = content.lessons[dayN % content.lessons.length];
  return { id: l.id, title: l.title, type: "lesson" };
}

/** O histórico como estava no começo do dia: tira tudo o que foi registrado hoje (práticas, leituras,
    anotações, pensamentos, missões de mentor), para nada do que você faz hoje trocar a missão do dia. */
function beforeToday(s: UserState, today: string): UserState {
  const tz = s.profile.timezone;
  const old = (ts: number | null | undefined) => ts == null || dayKey(ts, tz) !== today;
  return {
    ...s,
    completions: s.completions.filter(c => old(c.ts)),
    mindfulness: s.mindfulness.filter(m => old(m.ts)),
    quests: s.quests.filter(q => old(q.ts)),
    experiments: s.experiments.filter(e => old(e.ts)).map(e => (e.status === "concluido" && !old(e.doneTs ?? e.ts) ? { ...e, status: "planejado" as const, doneTs: null } : e)),
    reads: Object.fromEntries(Object.entries(s.reads).filter(([, ts]) => old(ts))),
    journal: s.journal.filter(j => old(j.ts)),
    inventory: s.inventory.filter(i => old(i.ts)),
    rpg: {
      ...s.rpg,
      thoughts: (s.rpg?.thoughts ?? []).filter(t => old(t.ts)),
      // missões de mentor aceitas hoje ainda não existiam; as entregues hoje ainda estavam abertas
      quests: Object.fromEntries(Object.entries(s.rpg?.quests ?? {}).filter(([, q]) => old(q.startedTs)).map(([id, q]) => [id, old(q.doneTs) ? q : { ...q, doneTs: null }])),
      bosses: (s.rpg?.bosses ?? []).filter(b => old(b.ts)).map(b => ({ ...b, defeatedTs: old(b.defeatedTs) ? b.defeatedTs : null, steps: b.steps.map(x => (old(x.doneTs) ? x : { ...x, doneTs: null })) }))
    }
  };
}

/** Checklist do dia. Mesma entrada, mesma saída. */
export function dayPlan(s: UserState, content: Content, now = Date.now()): DayItem[] {
  const tz = s.profile.timezone;
  const today = dayKey(now, tz);
  const isToday = (ts: number | null | undefined) => ts != null && dayKey(ts, tz) === today;
  const base = beforeToday(s, today);
  const items: DayItem[] = [];

  // calcula como se fosse o começo do dia, para a hora (limiares de "há N dias") também não mexer na lista
  const noon = Date.parse(`${today}T12:00:00Z`);
  const at = dayKey(noon, tz) === today ? noon : now;
  const { step } = pickNextStep(base, content, at);
  if (step) {
    const done =
      step.kind === "experiment" ? s.experiments.some(e => e.id === step.id && e.status === "concluido" && isToday(e.doneTs ?? e.ts))
      : step.kind === "boss" ? !!s.rpg?.bosses.find(b => b.id === step.id)?.steps.some(x => isToday(x.doneTs))
      : step.kind === "mind" ? s.mindfulness.some(m => m.practiceId === step.id && isToday(m.ts))
      : s.completions.some(c => c.activityId === step.id && isToday(c.ts));
    items.push({ kind: "mission", step, id: step.id, title: step.title, done });
  }

  // o passo da trilha ativa (só se ela já estava ativa no começo do dia; fica fixo até o dia virar)
  const tr = trailDay(s, base, TRAILS, today);
  if (tr) items.push({ kind: "trail", id: `${tr.trail.id}:${tr.step}`, title: tr.title, trail: { id: tr.trail.id, name: tr.trail.name, step: tr.step }, done: tr.done });

  const mind = rankNextSteps(base, content, at).find(x => x.kind === "mind" && x.id !== step?.id)?.id ?? content.practices.find(p => p.id !== step?.id)?.id;
  const p = content.practices.find(x => x.id === mind);
  // qualquer pausa feita hoje conta: o que importa é parar um pouco, não qual prática
  if (p) items.push({ kind: "mind", id: p.id, title: p.name, done: s.mindfulness.some(m => isToday(m.ts) && m.practiceId !== (step?.kind === "mind" ? step.id : "")) });

  const idea = ideaOfDay(content, dayNumber(now, tz));
  if (idea) items.push({ kind: "idea", id: idea.id, title: idea.title, idea: idea.type, done: isToday(s.reads[idea.id]) });
  return items;
}
