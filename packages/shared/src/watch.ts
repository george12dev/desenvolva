/* "Quanto você ficou se vigiando?" (docs/specs/quanto-me-vigiei.md): pergunta opcional, de 0 a 10,
   ao concluir um desafio de atenção. Serve para ver com o tempo se o vigiar diminui.
   Nunca dá XP, não tem meta nem sequência, e subir de novo é normal. */
import type { Activity, Completion } from "./types";

export const WATCH_QUESTION = "Quanto você ficou se vigiando?";
export const WATCH_HINT = "Olhar, aparência, se alguém reparou. Responda pela impressão. Pode pular.";
export const WATCH_SCALE: [low: string, high: string] = ["0 · nada", "10 · o tempo todo"];
/** Quantas respostas a Evolução mostra. */
export const WATCH_SHOWN = 20;

/** Desligada desde o passo 6 dos três pilares (docs/specs/simplificar.md): o pilar 1 é sobre participar,
    não fiscalizar. As respostas antigas continuam na Evolução. Para religar, troque para true. */
export const WATCH_ASK_ON = false;

/** A pergunta aparecia nos desafios de atenção (módulo A). */
export function asksWatch(a: Pick<Activity, "module">): boolean {
  return WATCH_ASK_ON && a.module === "A";
}

/** As respostas, da mais antiga para a mais nova (só as últimas WATCH_SHOWN). */
export function watchSeries(completions: Completion[]): { ts: number; value: number; activityId: string }[] {
  return completions.filter(c => c.watch != null).sort((a, b) => a.ts - b.ts)
    .map(c => ({ ts: c.ts, value: c.watch as number, activityId: c.activityId })).slice(-WATCH_SHOWN);
}

const avg = (xs: number[]) => Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10;

/** Uma frase comparando o começo com agora (média das 3 primeiras x das 3 últimas). */
export function watchTrend(completions: Completion[]): string {
  const xs = completions.filter(c => c.watch != null).sort((a, b) => a.ts - b.ts).map(c => c.watch as number);
  if (xs.length === 0) return "Ainda sem respostas. A pergunta aparece ao concluir um desafio de atenção.";
  if (xs.length < 4) return "Com mais algumas respostas, dá para ver se o vigiar está diminuindo.";
  const n = Math.min(3, Math.floor(xs.length / 2));
  const first = avg(xs.slice(0, n)), last = avg(xs.slice(-n));
  const fmt = (v: number) => String(v).replace(".", ",");
  if (last < first) return `No começo você se vigiava em média ${fmt(first)}; nas últimas vezes, ${fmt(last)}. O vigiar está diminuindo. Dias de subir de novo são normais.`;
  if (last > first) return `No começo a média era ${fmt(first)}; nas últimas vezes, ${fmt(last)}. Fases mais difíceis acontecem e não apagam o que você treinou.`;
  return `A média ficou parecida (${fmt(last)}). Mudar isso leva tempo, e cada treino conta.`;
}
