/* Escada de desafios (docs/specs/escada-de-desafios.md): os desafios que já existem, em 3 degraus
   pela dificuldade (1 Leve, 2 Moderada, 3 Intensa). Subir é escolha da pessoa e só abre com
   3 desafios diferentes feitos no degrau de baixo. Sem prazo, sem sequência, sem XP extra. */
import { dayKey } from "./rules";
import type { Activity, Content, UserState } from "./types";

export const LADDER_STEPS = [1, 2, 3] as const;
export type LadderStep = (typeof LADDER_STEPS)[number];
/** Quantos desafios diferentes feitos num degrau abrem o próximo. */
export const LADDER_TO_CLIMB = 3;
/** Aviso fixo dos desafios (docs/specs/lugares-reais-e-participar.md): desafio não é prova nem nota. */
export const CHALLENGE_AIM = "O objetivo não é parecer natural nem sentir pouca ansiedade. É participar sem deixar o controle decidir.";
/** O norte de longo prazo, no topo da Evolução. */
export const LIFE_AIM = "Prestar menos atenção em como você é visto e mais no que está vivendo.";
/** Quantos desafios a escada mostra para escolher. */
export const LADDER_OPTIONS = 3;

/** Os desafios do app: atividades marcadas como desafio ou do módulo A (as mesmas de "Desafios graduais"). */
export function challenges(content: Content): Activity[] {
  return content.activities.filter(a => a.challenge || a.module === "A");
}
export function isChallenge(content: Content, id: string): boolean {
  return challenges(content).some(a => a.id === id);
}

export interface LadderRung { step: LadderStep; total: number; done: number; open: boolean }

/** Cada degrau: quantos desafios tem, quantos diferentes você já fez e se está aberto. */
export function ladder(s: UserState, content: Content): LadderRung[] {
  const all = challenges(content);
  const doneIds = new Set(s.completions.map(c => c.activityId));
  const rungs = LADDER_STEPS.map(step => {
    const list = all.filter(a => a.diff === step);
    return { step, total: list.length, done: list.filter(a => doneIds.has(a.id)).length, open: true };
  });
  rungs.forEach((r, i) => { r.open = i === 0 || (rungs[i - 1].open && rungs[i - 1].done >= LADDER_TO_CLIMB); });
  return rungs;
}

/** O degrau a mostrar: o guardado pela pessoa, se estiver aberto; senão o mais alto aberto abaixo dele. */
export function ladderCurrent(rungs: LadderRung[], saved: number | null | undefined): LadderStep {
  const want = rungs.find(r => r.step === saved) ? (saved as LadderStep) : 1;
  return [...rungs].reverse().find(r => r.open && r.step <= want)?.step ?? 1;
}

function hash(str: string) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

/** Lugares que dá para marcar em "Seus lugares" (docs/specs/meus-lugares.md): os contextos do app, menos "Em casa". */
export function placeOptions(content: Content): { id: string; name: string }[] {
  return Object.entries(content.contexts).filter(([id]) => id !== "casa").map(([id, name]) => ({ id, name }));
}

/** Os desafios do degrau para escolher hoje: primeiro os que você ainda não fez, e entre eles os dos seus lugares
    (`places`, opcional); depois numa ordem que muda por dia (e com "outros desafios", `shift`). Fixos durante o dia. */
export function ladderOptions(s: UserState, content: Content, step: LadderStep, now = Date.now(), shift = 0, places: string[] = []): Activity[] {
  const day = dayKey(now, s.profile.timezone);
  const doneIds = new Set(s.completions.map(c => c.activityId));
  const list = challenges(content).filter(a => a.diff === step)
    .map(a => ({ a, k: hash(`${day}:${shift}:${a.id}`) }))
    .sort((x, y) => Number(doneIds.has(x.a.id)) - Number(doneIds.has(y.a.id))
      || Number(!places.includes(x.a.ctx)) - Number(!places.includes(y.a.ctx)) || x.k - y.k)
    .map(x => x.a);
  return list.slice(0, LADDER_OPTIONS);
}

/** O desafio escolhido para hoje, se houver (guardado em profile.reroll.pick, vale só no dia). */
export function pickedToday(s: UserState, now = Date.now()): string | null {
  const r = s.profile.reroll;
  return r?.pick && r.day === dayKey(now, s.profile.timezone) ? r.pick : null;
}
