/* Teste de hábito de proteção e cartões de bolso (spec docs/specs/dentro-fora-habito-cartao.md).
   O teste de hábito é um experimento comum, gravado com um formato reconhecível; os cartões vêm sozinhos
   do que a pessoa já fez. Nada aqui mexe em XP. */
import type { Experiment } from "./types";
import type { ThoughtRecord } from "./rpg-monsters";

const HABIT_PREFIX = "Largar de propósito: ";

/** O comportamento testado num teste de hábito. */
export const habitTry = (habit: string) => HABIT_PREFIX + habit;

/** Experimento criado pelo teste curto de hábito (abre o resultado curto, não o assistente de 10 etapas). */
export const isHabitTest = (e: Pick<Experiment, "safety" | "tryBehavior">) =>
  e.safety.length === 1 && e.tryBehavior === habitTry(e.safety[0]!);

/** Medos prontos para tocar no teste de hábito e no experimento (spec docs/specs/perguntas-simples-experimento.md). */
export const FEAR_OPTIONS = ["Vão perceber que estou nervoso", "Vou travar", "Alguém vai comentar ou rir", "Vão achar estranho", "Vou ficar mal e ter que sair"];

export interface PocketCard { id: string; ts: number; front: string; back: string; tested: boolean; where: string }

export const POCKET_CARDS_MAX = 12;

/** Cartões de dois lados: na frente o pensamento ansioso, no verso a resposta. Testados primeiro. */
export function pocketCards(s: { experiments: Experiment[]; rpg: { thoughts: ThoughtRecord[] } }): PocketCard[] {
  const tested = s.experiments
    .filter(e => e.status === "concluido" && e.prediction.trim() && e.learning.trim())
    .map(e => ({ id: e.id, ts: e.doneTs ?? e.ts, front: e.prediction.trim(), back: e.learning.trim(), tested: true, where: e.situation }));
  const thoughts = s.rpg.thoughts
    .filter(t => t.thought.trim() && t.response.trim())
    .map(t => ({ id: t.id, ts: t.ts, front: t.thought.trim(), back: t.response.trim(), tested: false, where: "" }));
  const newest = (a: PocketCard, b: PocketCard) => b.ts - a.ts;
  return [...tested.sort(newest), ...thoughts.sort(newest)].slice(0, POCKET_CARDS_MAX);
}
