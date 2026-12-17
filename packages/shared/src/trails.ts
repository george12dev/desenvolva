/* Trilhas guiadas (spec docs/specs/trilhas.md).
   Uma trilha é um caminho para um objetivo real: ~10 passos em 3 etapas (Entender, Treinar em casa, Na vida
   real), terminando num chefe. Cada passo usa uma peça que já existe (lição, pensamento, pausa, tarefa,
   experimento, chefe) e se marca sozinho a partir dos registros: nada aqui dá ou tira XP.

   - Passos em ordem: cada um conta só o que foi feito depois do anterior (lição já lida conta na hora).
   - Uma trilha ativa por vez. Pausar ou trocar não apaga nada: o progresso vem dos registros.
   - O conteúdo de cada trilha mora em ./trilhas/<id>.ts. */
import type { AppAreaId } from "./area-progress";
import { dayKey } from "./rules";
import type { QuestCond } from "./rpg-world";
import type { UserState } from "./types";

/** Condição de um passo: as mesmas das missões de mentor, mais "vencer um chefe". */
export type TrailCond = Exclude<QuestCond, { k: "bossStep" }> | { k: "boss" };
export interface TrailStep { title: string; text: string; cond: TrailCond }
export type TrailRegion = "floresta" | "vale" | "montanhas" | "jardim" | "templo" | "horizonte";
export interface Trail {
  id: string;
  /** o que a pessoa quer fazer ("Puxar conversa"), nunca o problema */
  name: string;
  goal: string;
  area: AppAreaId;
  /** mentor que apresenta a trilha (id de MENTORS) */
  mentor: string;
  /** região do chefe da trilha */
  region: TrailRegion;
  intro: string[];
  /** 3 etapas (Entender, Treinar em casa, Na vida real) ou, num plano por semanas, 4 (Semana 1 a 4) */
  stages: { name: string; steps: TrailStep[] }[];
  /** modelo do chefe (a pessoa pode mudar os textos): situação + 3 a 5 degraus */
  boss: { title: string; steps: string[] };
  farewell: string;
}

/** Progresso guardado: quando começou, quando ficou ativa por último, quando foi pausada por último e quando terminou. */
export interface TrailProgress { startedTs: number; activeTs: number | null; pausedTs: number | null; doneTs: number | null }

/** Prefixo do id guardado na tabela de progresso (a mesma das missões de mentor). */
export const TRAIL_KEY = "trilha:";

type TrailState = Pick<UserState, "completions" | "mindfulness" | "experiments" | "reads" | "journal" | "inventory"> & { rpg: Pick<UserState["rpg"], "thoughts" | "bosses"> };

/** Quando cada registro que serve para a condição aconteceu, em ordem, só os que passam em `ok`. */
function condTimes(s: TrailState, c: TrailCond, ok: (ts: number) => boolean): number[] {
  const ts = (() => {
    switch (c.k) {
      case "mind": return s.mindfulness.filter(m => !c.ids || c.ids.includes(m.practiceId)).map(m => m.ts);
      case "act": return s.completions.filter(x => !c.ids || c.ids.includes(x.activityId)).map(x => x.ts);
      case "expPlanned": return s.experiments.map(e => e.ts);
      case "expDone": return s.experiments.filter(e => e.status === "concluido").map(e => e.doneTs ?? e.ts);
      case "thought": return s.rpg.thoughts.filter(t => !c.ids || c.ids.includes(t.monsterId)).map(t => t.ts);
      case "journal": return s.journal.map(j => j.ts);
      case "inv": return s.inventory.map(i => i.ts);
      case "boss": return s.rpg.bosses.filter(b => b.defeatedTs).map(b => b.defeatedTs!);
      // lição já lida conta na hora (a leitura guarda só a primeira vez)
      case "read": return [];
    }
  })();
  return ts.filter(ok).sort((a, b) => a - b);
}
const need = (c: TrailCond) => ("n" in c ? c.n : 1);

export const trailSteps = (t: Trail) => t.stages.flatMap((st, stage) => st.steps.map(x => ({ ...x, stage })));

export interface TrailStatus {
  started: boolean; done: boolean;
  /** índice do passo atual (= total quando terminou) */
  step: number; total: number;
  /** etapa do passo atual (de 0 até o número de etapas - 1) */
  stage: number;
  /** quantos registros o passo atual já tem e quantos pede */
  have: number; need: number;
  /** quando cada passo foi feito (null = ainda não) */
  doneAt: (number | null)[];
}

/** Situação de uma trilha. Mesma entrada, mesma saída. */
export function trailStatus(s: TrailState, t: Trail, p: TrailProgress | undefined): TrailStatus {
  const steps = trailSteps(t);
  const doneAt: (number | null)[] = steps.map(() => null);
  if (!p) return { started: false, done: false, step: 0, total: steps.length, stage: 0, have: 0, need: need(steps[0].cond), doneAt };
  let since = p.startedTs, first = true, step = 0, have = 0;
  for (; step < steps.length; step++) {
    const c = steps[step].cond;
    const after = (ts: number) => (first ? ts >= since : ts > since);
    const times = c.k === "read" ? (s.reads[c.id] != null ? [Math.max(s.reads[c.id], since)] : []) : condTimes(s, c, after);
    if (times.length < need(c)) { have = times.length; break; }
    doneAt[step] = since = times[need(c) - 1];
    first = false;
  }
  const done = !!p.doneTs || step >= steps.length;
  const cur = steps[Math.min(step, steps.length - 1)];
  return { started: true, done, step, total: steps.length, stage: done ? t.stages.length - 1 : cur.stage, have: done ? need(cur.cond) : have, need: need(cur.cond), doneAt };
}

/** A trilha que estava ativa num instante (a última que ficou ativa até ali, sem pausa depois, ainda não terminada). */
function activeAt(s: { trails?: Record<string, TrailProgress> }, all: Trail[], at: (ts: number) => boolean): Trail | null {
  let best: { t: Trail; ts: number } | null = null;
  for (const t of all) {
    const p = s.trails?.[TRAIL_KEY + t.id];
    if (!p?.activeTs || !at(p.activeTs)) continue;
    if (p.pausedTs != null && p.pausedTs >= p.activeTs && at(p.pausedTs)) continue;
    if (p.doneTs != null && at(p.doneTs)) continue;
    if (!best || p.activeTs > best.ts) best = { t, ts: p.activeTs };
  }
  return best?.t ?? null;
}

/** A trilha ativa agora (no máximo uma), ou null. Uma trilha que terminou deixa de ser ativa. */
export function activeTrail(s: TrailState & { trails?: Record<string, TrailProgress> }, all: Trail[]): Trail | null {
  const t = activeAt(s, all, () => true);
  return t && !trailStatus(s, t, s.trails?.[TRAIL_KEY + t.id]).done ? t : null;
}

export interface TrailDayItem { trail: Trail; step: number; title: string; done: boolean }

/** O passo da trilha na meta de hoje. Só entra se a trilha já estava ativa no começo do dia, e fica fixo até o
    dia virar: é o passo em que a trilha estava no começo do dia, feito com qualquer avanço nele.
    `base` é o estado como estava no começo do dia (sem os registros de hoje). */
export function trailDay(s: UserState, base: UserState, all: Trail[], today: string): TrailDayItem | null {
  const tz = s.profile.timezone;
  const t = activeAt(s, all, ts => dayKey(ts, tz) < today);
  if (!t) return null;
  const p = s.trails?.[TRAIL_KEY + t.id];
  const before = trailStatus(base, t, p && { ...p, doneTs: p.doneTs != null && dayKey(p.doneTs, tz) < today ? p.doneTs : null });
  if (before.done) return null;
  const now = trailStatus(s, t, p);
  return { trail: t, step: before.step, title: trailSteps(t)[before.step].title, done: now.step > before.step || now.have > before.have };
}
