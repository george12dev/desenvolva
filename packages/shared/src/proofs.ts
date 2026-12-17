/* Lembrar das provas na hora de tentar de novo (spec docs/specs/lembrar-das-provas.md).
   Quando a pessoa repete uma situação, mostra o que ela imaginou e o que aconteceu da última vez.
   Só lê experimentos concluídos; nada aqui mexe em XP. */
import { challenges } from "./escada";
import type { Content, Experiment, UserState } from "./types";

const norm = (x: string) => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Mesma situação: igual sem acentos e maiúsculas, ou uma contém a outra (com pelo menos 4 letras). */
export function sameSituation(a: string, b: string): boolean {
  const x = norm(a), y = norm(b);
  if (x.length < 4 || y.length < 4) return x === y && x.length > 0;
  return x === y || x.includes(y) || y.includes(x);
}

export interface PastProof {
  /** o último concluído nessa situação */
  last: Experiment;
  /** quantas vezes foi testada */
  n: number;
  /** em quantas o que a pessoa temia aconteceu por inteiro */
  full: number;
}

const tested = (e: Experiment) => e.status === "concluido" && !!e.happened;

/** O que a pessoa já descobriu nessa situação, ou null se ela ainda não testou. */
export function pastProof(exps: Experiment[], situation: string): PastProof | null {
  const same = exps.filter(e => tested(e) && sameSituation(e.situation, situation)).sort((a, b) => (b.doneTs ?? 0) - (a.doneTs ?? 0));
  if (!same.length) return null;
  return { last: same[0]!, n: same.length, full: same.filter(e => e.happened === "sim").length };
}

/** Situações já testadas, das mais recentes, sem repetir. */
export function triedSituations(exps: Experiment[], max: number): string[] {
  const out: string[] = [];
  for (const e of exps.filter(tested).sort((a, b) => (b.doneTs ?? 0) - (a.doneTs ?? 0))) {
    if (out.length >= max) break;
    if (!out.some(x => norm(x) === norm(e.situation))) out.push(e.situation);
  }
  return out;
}

/* ---------- Provas do que você fez (docs/specs/pilares-escolhidos.md) ---------- */

export interface ActionProof { id: string; ts: number; kind: "experimento" | "desafio"; text: string; detail: string }

/** O que a pessoa fez de verdade, do mais recente: experimentos concluídos e desafios feitos.
    Um desafio feito como experimento aparece uma vez só (como experimento). Só lê; não pede nada nem dá XP. */
export function actionProofs(s: Pick<UserState, "experiments" | "completions">, content: Content): ActionProof[] {
  const names = new Map(challenges(content).map(a => [a.id, a.name]));
  const exps = s.experiments.filter(e => e.status === "concluido");
  const out: ActionProof[] = exps.map(e => ({ id: e.id, ts: e.doneTs ?? e.ts, kind: "experimento", text: e.situation, detail: e.learning || e.facts }));
  for (const c of s.completions) {
    const name = names.get(c.activityId);
    if (!name) continue;
    if (exps.some(e => e.activityId === c.activityId && Math.abs((e.doneTs ?? e.ts) - c.ts) < 120_000)) continue;
    out.push({ id: c.id, ts: c.ts, kind: "desafio", text: name, detail: c.note });
  }
  return out.sort((a, b) => b.ts - a.ts);
}
