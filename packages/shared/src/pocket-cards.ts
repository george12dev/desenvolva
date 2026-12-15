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
export const FEAR_OPTIONS = ["Vão perceber que estou nervoso", "Vão ficar me olhando", "Vou travar", "Alguém vai comentar ou rir", "Vão achar estranho", "Vou ficar mal e ter que sair"];

/** Hábitos de proteção comuns em lugares do dia a dia (spec docs/specs/habitos-do-dia-a-dia.md). */
export const DAILY_HABITS = ["Escanear o lugar", "Me vigiar o tempo todo", "Falar mais baixo", "Ficar tenso, travado"];

/** Opções de hábito para tocar: os seus mais registrados primeiro, depois os do dia a dia e os do conteúdo, sem repetir. */
export function habitOptions(experiments: Pick<Experiment, "safety">[], suggestions: string[], max = 4): string[] {
  const n = new Map<string, number>();
  for (const e of experiments) for (const h of e.safety) n.set(h, (n.get(h) ?? 0) + 1);
  const mine = [...n.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map(([h]) => h);
  const seen = new Set<string>(), out: string[] = [];
  for (const h of [...mine, ...DAILY_HABITS, ...suggestions]) {
    const k = h.trim().toLowerCase();
    if (k && !seen.has(k)) { seen.add(k); out.push(h.trim()); }
  }
  return out;
}

/** O que fazer na hora, com a atenção para fora, para cada hábito do dia a dia (spec docs/specs/habitos-do-dia-a-dia.md). */
const OUTSIDE_TIPS: Record<string, string> = {
  "escanear o lugar": "Em vez de checar tudo, escolha uma coisa só e repare nela: uma cor, um som, um cheiro.",
  "me vigiar o tempo todo": "Quando notar que está se vigiando, volte para o que está fazendo: o que as mãos pegam, o que você ouve.",
  "falar mais baixo": "Fale uma frase no seu volume normal e repare como a outra pessoa reage.",
  "ficar tenso, travado": "Solte os ombros e a mandíbula e sinta os pés no chão por três respirações."
};
const OUTSIDE_DEFAULT = "Repare em três detalhes do lugar: uma cor, um som e alguém fazendo algo comum.";
const LOOKING_TIP = "Faça a conta na hora: quantas pessoas estão olhando para você de verdade agora?";

/** Uma ação de atenção para fora para a próxima saída. Se o medo era de estarem olhando, conferir na hora vem primeiro. */
export function outsideTip(habit: string, fear = ""): string {
  if (/olhand|olhar|reparar|observ/i.test(fear)) return LOOKING_TIP;
  return OUTSIDE_TIPS[habit.trim().toLowerCase()] ?? OUTSIDE_DEFAULT;
}

/** "Contar como foi uma saída": relato gravado como experimento concluído, sem largar hábito. */
export const OUTING_TRY = "Fui mesmo assim";
export const isOuting = (e: Pick<Experiment, "tryBehavior">) => e.tryBehavior === OUTING_TRY;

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
