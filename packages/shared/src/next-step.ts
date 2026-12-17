/* Próximo passo personalizado do Início: um motor de regras determinístico (sem IA, sem sorteio).
   Lê só o histórico que já existe (o que você fez, quando, em que estilo, a dificuldade que marcou,
   o que ficou em andamento) e devolve uma lista curta e ordenada de sugestões, cada uma com uma
   frase do porquê. O Início mostra uma por vez; "outra sugestão" passa para a seguinte.

   Regras duras (não mudar sem rever docs/RPG.md):
   - nada aqui dá ou tira XP, nem lê crença/ansiedade para decidir algo;
   - pausas nunca pesam contra: depois de um tempo parado, a sugestão fica mais leve, nunca mais difícil;
   - a dificuldade sugerida nunca passa da que você escolheu; não há exposição forçada;
   - os textos não cobram, não comparam e não falam em atraso.

   Ponto de extensão: `rankNextSteps` aceita `extraScore`, uma função opcional que soma pontos a um
   candidato (por exemplo, vinda de uma camada de IA). O motor continua decidindo e explicando. */
import { activityDoneToday, byId, dayKey, DAY, isReturn } from "./rules";
import { AREAS, FOCUS_AREAS, NEW_AREAS, type AreaId } from "./rpg";
import { SKILLS } from "./rpg-skills";
import { MENTOR_BY_ID, bossHp, questStatus, type QuestCond } from "./rpg-world";
import { pickedToday } from "./escada";
import type { Content, ModuleId, UserState } from "./types";

export type NextStepKind = "experiment" | "quest" | "boss" | "activity" | "mind";
export type NextStepWhy = "pending" | "quest" | "boss" | "gentle" | "style" | "revisit" | "new" | "priority" | "favorite" | "mentor" | "newArea" | "picked" | "default";

export interface NextStep {
  kind: NextStepKind;
  /** experiment: id do experimento; quest/activity: id da atividade; boss: id do chefe; mind: id da prática. */
  id: string;
  /** Só para chefes: índice do degrau sugerido. */
  step?: number;
  title: string;
  /** Uma frase curta explicando por que esta sugestão. */
  reason: string;
  why: NextStepWhy;
  style: AreaId | null;
  diff: number;
  dur: number;
}

/** Quantas opções "outra sugestão" percorre antes de voltar à primeira. */
export const NEXT_STEP_MAX = 6;
const STYLE_WINDOW = 30 * DAY;
const REVISIT_AFTER = 14 * DAY;
const TOO_RECENT = 2 * DAY;

const MODULE_STYLE: Record<ModuleId, AreaId> = {
  A: "atencao", B: "mindful", C: "experimento", D: "estima", E: "conversa", F: "estoico",
  G: "comunica", H: "corpo", I: "autocomp", J: "valores"
};
/** Dia da semana (0 = domingo) em que uma área nova ainda não praticada é sugerida. Um por semana, sem cobrança. */
export const NEW_AREA_WEEKDAY = 3;
const AREA_NAME = Object.fromEntries(AREAS.map(a => [a.id, a.name])) as Record<AreaId, string>;

/** Estilo de prática de uma atividade: a técnica da árvore que a usa como prática principal, depois qualquer uso, depois o módulo. */
export function activityStyle(activityId: string, module: ModuleId): AreaId {
  // áreas novas: a área é a do módulo, mesmo que a tarefa também treine uma técnica do Kit
  if (NEW_AREAS.includes(MODULE_STYLE[module])) return MODULE_STYLE[module];
  const main = SKILLS.find(k => k.practice.kind === "activity" && k.practice.id === activityId);
  if (main) return main.area;
  const any = SKILLS.find(k => k.uses.some(u => u.k === "act" && u.ids.includes(activityId)));
  return any ? any.area : MODULE_STYLE[module];
}

/** Quantas vezes cada estilo foi praticado na janela (só contagem de registros, nunca sentimentos). */
export function styleCounts(s: UserState, content: Content, now: number): Record<AreaId, number> {
  const since = now - STYLE_WINDOW;
  const n = Object.fromEntries(AREAS.map(a => [a.id, 0])) as Record<AreaId, number>;
  const act = byId(content.activities);
  for (const c of s.completions) if (c.ts >= since && act[c.activityId]) n[activityStyle(c.activityId, act[c.activityId].module)]++;
  for (const m of s.mindfulness) if (m.ts >= since) n.mindful++;
  for (const e of s.experiments) if (e.status === "concluido" && (e.doneTs ?? e.ts) >= since) n.experimento++;
  for (const j of s.journal) if (j.ts >= since) n.estima++;
  for (const i of s.inventory) if (i.ts >= since) n.estima++;
  const stoic = new Set(content.stoic.map(x => x.id));
  for (const [id, ts] of Object.entries(s.reads)) if (stoic.has(id) && ts >= since) n.estoico++;
  for (const t of s.rpg?.thoughts ?? []) if (t.ts >= since) n.mindful++;
  return n;
}

/** Áreas novas que a pessoa nunca praticou (em todo o histórico), na ordem de AREAS. */
export function newAreasToMeet(s: UserState, content: Content): AreaId[] {
  const act = byId(content.activities);
  const met = new Set(s.completions.filter(c => act[c.activityId]).map(c => activityStyle(c.activityId, act[c.activityId].module)));
  return NEW_AREAS.filter(a => !met.has(a));
}

/** No dia do convite (um por semana), a área nova sugerida; gira entre as que faltam conhecer. Fora dele, null. */
export function newAreaInvite(s: UserState, content: Content, now: number): AreaId | null {
  const dayN = Math.floor(Date.parse(dayKey(now, s.profile.timezone)) / DAY);
  if ((dayN + 4) % 7 !== NEW_AREA_WEEKDAY) return null; // dia 0 (1/1/1970) foi uma quinta
  const left = newAreasToMeet(s, content);
  return left.length ? left[Math.floor(dayN / 7) % left.length]! : null;
}

/** Dificuldade-alvo: a que você escolheu, um degrau mais leve depois de uma pausa ou de algo que você marcou como difícil. */
export function targetDifficulty(s: UserState, now: number): { diff: number; gentle: "pause" | "hard" | null } {
  const chosen = Math.min(3, Math.max(1, Math.round(s.profile.difficulty || 1)));
  const last = s.experiments.filter(e => e.status === "concluido").sort((a, b) => (b.doneTs ?? b.ts) - (a.doneTs ?? a.ts))[0];
  const gentle = isReturn(s, now) ? "pause" : last && last.diff >= 3 && (last.doneTs ?? last.ts) > now - 7 * DAY ? "hard" : null;
  return { diff: gentle ? Math.max(1, chosen - 1) : chosen, gentle };
}

interface Candidate { kind: "activity" | "mind"; id: string; title: string; style: AreaId; diff: number; dur: number; skills: string[] }
export type ExtraScore = (c: Readonly<Candidate>) => number;

const ago = (ms: number) => { const d = Math.max(1, Math.round(ms / DAY)); return d === 1 ? "1 dia" : `${d} dias`; };

/** Missões de mentor em andamento: a condição da missão atual, para dar um empurrão às práticas que a avançam. */
function mentorConds(s: UserState): { name: string; cond: QuestCond }[] {
  if (s.profile.rpgHidden) return [];
  const out: { name: string; cond: QuestCond }[] = [];
  for (const [id, p] of Object.entries(s.rpg?.quests ?? {})) {
    const m = MENTOR_BY_ID[id];
    if (!m || p.doneTs) continue;
    const st = questStatus(s, m, p);
    if (!st.done && m.quests[st.step]) out.push({ name: m.name, cond: m.quests[st.step].cond });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
const advances = (c: Candidate, cond: QuestCond) =>
  (cond.k === "mind" && c.kind === "mind" && (!cond.ids || cond.ids.includes(c.id))) ||
  (cond.k === "act" && c.kind === "activity" && (!cond.ids || cond.ids.includes(c.id)));

/** Lista ordenada de próximos passos (no máximo NEXT_STEP_MAX). Mesma entrada, mesma saída. */
export function rankNextSteps(s: UserState, content: Content, now = Date.now(), opts: { extraScore?: ExtraScore } = {}): NextStep[] {
  const out: NextStep[] = [];
  const act = byId(content.activities);

  // 1. O que já está em andamento vem primeiro: fechar um ciclo começado é o passo mais leve.
  // experimento com dia marcado só aparece a partir daquele dia (spec dentro-fora-habito-cartao)
  const today = dayKey(now, s.profile.timezone);
  const planned = s.experiments.filter(e => e.status === "planejado" && (!e.planDay || e.planDay <= today)).sort((a, b) => b.ts - a.ts)[0];
  if (planned) out.push({ kind: "experiment", id: planned.id, title: "Registrar o resultado do experimento", reason: "Você planejou este experimento. Anotar o que aconteceu, do jeito que foi, fecha o ciclo.", why: "pending", style: "experimento", diff: 1, dur: 5 });

  const active = s.quests.filter(q => q.status === "active" && act[q.activityId]).sort((a, b) => b.ts - a.ts)[0];
  if (active) { const a = act[active.activityId]; out.push({ kind: "quest", id: a.id, title: a.name, reason: "Você começou esta missão. Continuar de onde parou é um passo pequeno.", why: "quest", style: activityStyle(a.id, a.module), diff: a.diff, dur: a.dur }); }

  if (!s.profile.rpgHidden) {
    const boss = (s.rpg?.bosses ?? []).filter(b => !b.defeatedTs && bossHp(b) > 0).sort((a, b) => a.ts - b.ts)[0];
    if (boss) {
      const i = boss.steps.findIndex(x => !x.doneTs);
      out.push({ kind: "boss", id: boss.id, step: i, title: boss.steps[i].text, reason: `É o próximo degrau de “${boss.title}”, a situação que você escolheu. Só quando fizer sentido para você.`, why: "boss", style: "experimento", diff: 2, dur: 10 });
    }
  }

  // 2. Práticas novas, pontuadas por regras simples.
  const busy = new Set(s.quests.map(q => q.activityId));
  // tarefa já feita hoje não volta como sugestão no mesmo dia (docs/specs/tarefa-uma-vez-por-dia.md)
  for (const c of s.completions) if (dayKey(c.ts, s.profile.timezone) === today) busy.add(c.activityId);
  const pool: Candidate[] = [
    ...content.activities.filter(a => a.period === "diaria" && !busy.has(a.id))
      .map(a => ({ kind: "activity" as const, id: a.id, title: a.name, style: activityStyle(a.id, a.module), diff: a.diff, dur: a.dur, skills: a.skills })),
    ...content.practices.map(p => ({ kind: "mind" as const, id: p.id, title: p.name, style: "mindful" as AreaId, diff: 1, dur: 5, skills: p.skills }))
  ];
  if (!pool.length) return out.slice(0, NEXT_STEP_MAX);

  const styles = styleCounts(s, content, now);
  const offered = new Set(pool.map(c => c.style));
  // Área nova nunca praticada fica fora do balanço (com zero, ela ganharia sempre e inundaria o dia).
  // Ela aparece pelo convite semanal; depois da primeira tarefa, entra no balanço como as outras.
  const toMeet = new Set(newAreasToMeet(s, content));
  const balanced = AREAS.map(a => a.id).filter(id => offered.has(id) && !toMeet.has(id));
  const least = balanced.sort((a, b) => styles[a] - styles[b])[0];
  const leastIsRare = !!least && styles[least] < Math.max(...balanced.map(id => styles[id]));
  const invite = newAreaInvite(s, content, now);
  const target = targetDifficulty(s, now);
  const mentors = mentorConds(s);
  // Com todas (ou nenhuma) marcadas, destaque não distingue nada: não pesa nem vira motivo.
  const skillIds = new Set<string>(content.skills.map(k => k.id));
  const chosenSkills = s.profile.priorities.filter(p => skillIds.has(p));
  const allChosen = s.profile.priorities.length >= content.skills.length + FOCUS_AREAS.length;
  const prio = new Set<string>([
    ...(chosenSkills.length < content.skills.length ? chosenSkills : []),
    ...(allChosen ? [] : s.profile.priorities.filter(p => !skillIds.has(p)))
  ]);
  const skillName = Object.fromEntries(content.skills.map(k => [k.id, k.name]));

  const lastDone = (c: Candidate) => c.kind === "activity"
    ? s.completions.filter(x => x.activityId === c.id).reduce((m, x) => Math.max(m, x.ts), 0)
    : s.mindfulness.filter(x => x.practiceId === c.id).reduce((m, x) => Math.max(m, x.ts), 0);

  const scored = pool.map(c => {
    const why: { w: NextStepWhy; pts: number; text: string }[] = [];
    let sc = 1;
    const last = lastDone(c);
    if (c.diff > target.diff) sc -= 3 * (c.diff - target.diff); // nunca empurra para cima
    else sc -= (target.diff - c.diff) * 0.6;
    if (target.gentle && c.diff <= target.diff) why.push({ w: "gentle", pts: 2.2, text: target.gentle === "pause" ? "Para retomar no seu ritmo, algo leve e curto." : "Algo mais leve, já que o último experimento você marcou como difícil." });
    if (invite && c.style === invite) why.push({ w: "newArea", pts: 3, text: `${AREA_NAME[c.style]} é uma área nova no app. Se quiser conhecer, esta é uma boa porta de entrada.` });
    if (leastIsRare && c.style === least) why.push({ w: "style", pts: 2, text: `${AREA_NAME[c.style]} é o estilo que você menos praticou no último mês.` });
    if (last && now - last >= REVISIT_AFTER) why.push({ w: "revisit", pts: 1.4, text: `Você já fez isto há ${ago(now - last)}. Revisitar costuma mostrar o quanto já ficou mais fácil.` });
    if (!last) why.push({ w: "new", pts: 0.9, text: "É uma prática que você ainda não experimentou." });
    const p = c.skills.find(k => prio.has(k));
    if (p) why.push({ w: "priority", pts: 1.5, text: `Treina ${skillName[p] ?? p}, uma das suas prioridades.` });
    // área nova escolhida e ainda não praticada: puxa como o convite, todo dia, até a primeira tarefa
    else if (prio.has(c.style)) why.push({ w: "priority", pts: toMeet.has(c.style) ? 3 : 1.5, text: `${AREA_NAME[c.style]} é uma das áreas que você escolheu.` });
    if (s.profile.favorites.includes(c.id)) why.push({ w: "favorite", pts: 1.2, text: "Está entre as suas favoritas." });
    const m = mentors.find(x => advances(c, x.cond));
    if (m) why.push({ w: "mentor", pts: 1.5, text: `Também avança a missão de ${m.name}.` });
    if (last && now - last < TOO_RECENT) sc -= 3; // variar, sem repetir o de ontem
    sc += why.reduce((a, x) => a + x.pts, 0) + (opts.extraScore?.(c) ?? 0);
    const top = [...why].sort((a, b) => b.pts - a.pts)[0];
    return { c, sc, top };
  }).sort((a, b) => b.sc - a.sc || a.c.id.localeCompare(b.c.id));

  // Escolha gulosa com variedade: cada estilo já na lista pesa contra o próximo do mesmo estilo,
  // para que "outra sugestão" mostre algo de fato diferente.
  const used: Partial<Record<AreaId, number>> = {};
  for (const st of out) if (st.style) used[st.style] = (used[st.style] ?? 0) + 1;
  const left = [...scored];
  while (out.length < NEXT_STEP_MAX && left.length) {
    const val = (x: (typeof left)[number]) => x.sc - 1.5 * (used[x.c.style] ?? 0);
    let bi = 0;
    for (let i = 1; i < left.length; i++) if (val(left[i]) > val(left[bi])) bi = i;
    const [{ c, top }] = left.splice(bi, 1);
    used[c.style] = (used[c.style] ?? 0) + 1;
    out.push({ kind: c.kind, id: c.id, title: c.title, style: c.style, diff: c.diff, dur: c.dur, why: top?.w ?? "default", reason: top?.text ?? "Uma prática curta para hoje." });
  }
  return out;
}

/** O passo mostrado agora: a n-ésima opção da lista, onde n = quantas vezes você pediu "outra sugestão" hoje. */
export function pickNextStep(s: UserState, content: Content, now = Date.now(), opts: { extraScore?: ExtraScore } = {}): { step: NextStep | null; index: number; total: number } {
  const list = rankNextSteps(s, content, now, opts);
  // desafio escolhido na escada para hoje: ele é a tarefa do dia ("outra sugestão" desfaz)
  const picked = pickedToday(s, now);
  // depois de feito hoje, ele já não é o próximo passo (a meta do dia mostra como feito)
  const pa = picked && !activityDoneToday(s, picked, now) ? content.activities.find(a => a.id === picked) : null;
  if (pa) return { step: { kind: "activity", id: pa.id, title: pa.name, style: activityStyle(pa.id, pa.module), diff: pa.diff, dur: pa.dur, why: "picked", reason: "Você escolheu este desafio na sua escada." }, index: 0, total: Math.max(list.length, 1) };
  if (!list.length) return { step: null, index: 0, total: 0 };
  const day = dayKey(now, s.profile.timezone);
  const n = s.profile.reroll?.day === day ? s.profile.reroll.n : 0;
  const index = n % list.length;
  return { step: list[index], index, total: list.length };
}

/** Quantas práticas você concluiu hoje (missões, mindfulness, experimentos, degraus de chefe).
    Serve só para o Início saber que a missão do dia já foi feita e oferecer "mais uma" ou "parar por hoje".
    Não conta leituras nem anotações, não vira meta e não pesa contra ninguém. */
export function practicedToday(s: UserState, now = Date.now()): number {
  const tz = s.profile.timezone;
  const today = dayKey(now, tz);
  const isToday = (ts: number | null | undefined) => ts != null && dayKey(ts, tz) === today;
  return s.completions.filter(c => isToday(c.ts)).length
    + s.mindfulness.filter(m => isToday(m.ts)).length
    + s.experiments.filter(e => e.status === "concluido" && isToday(e.doneTs ?? e.ts)).length
    + (s.rpg?.bosses ?? []).reduce((n, b) => n + b.steps.filter(x => isToday(x.doneTs)).length, 0);
}
