/* Pergunta da quinzena: a cada 2 semanas, uma pergunta só, de 0 a 10.
   Serve para a pessoa ver, ao longo dos meses, se a ansiedade social atrapalha menos.
   Regras: nunca dá XP (o app não premia "menos ansiedade"), não cobra, não tem sequência,
   e pular não tem consequência. Responde pela impressão geral, sem precisar lembrar detalhes. */

export interface Checkin { id: string; ts: number; score: number }

export const CHECKIN_EVERY_DAYS = 14;
/** Não pergunta no primeiro dia de uso: a pessoa ainda está conhecendo o app. */
export const CHECKIN_FIRST_AFTER_DAYS = 1;
/** "Agora não" adia a pergunta por alguns dias, sem marcar nada. */
export const CHECKIN_SNOOZE_DAYS = 3;

export const CHECKIN_QUESTION = "Nas últimas 2 semanas, quanto a ansiedade social atrapalhou a sua vida?";
export const CHECKIN_HINT = "Responda pela impressão geral. Não precisa lembrar do que aconteceu em cada dia.";
export const CHECKIN_SCALE: [low: string, high: string] = ["0 · nada", "10 · muito"];

const DAY = 864e5;

/** A pergunta está esperando resposta? */
export function checkinDue(checkins: Checkin[], createdAt: number, now = Date.now(), snoozedUntil = 0): boolean {
  if (now < snoozedUntil) return false;
  if (now - createdAt < CHECKIN_FIRST_AFTER_DAYS * DAY) return false;
  const last = checkins.reduce((m, c) => Math.max(m, c.ts), 0);
  return now - last >= CHECKIN_EVERY_DAYS * DAY;
}

/** Quando a próxima pergunta aparece (para mostrar "próxima em …"). */
export function nextCheckin(checkins: Checkin[], createdAt: number): number {
  const last = checkins.reduce((m, c) => Math.max(m, c.ts), 0);
  return last ? last + CHECKIN_EVERY_DAYS * DAY : createdAt + CHECKIN_FIRST_AFTER_DAYS * DAY;
}

/** Texto neutro sobre a série, sem elogio nem cobrança: só descreve. */
export function checkinTrend(checkins: Checkin[]): string {
  const xs = [...checkins].sort((a, b) => a.ts - b.ts);
  if (xs.length === 0) return "Ainda sem respostas. A pergunta aparece no Início a cada 2 semanas.";
  if (xs.length === 1) return "Primeira resposta guardada. Com algumas respostas, dá para ver como isso muda com o tempo.";
  const first = xs[0]!.score, last = xs[xs.length - 1]!.score;
  if (last < first) return `Da primeira resposta (${first}) para a última (${last}), a ansiedade atrapalhou menos. Variações de uma quinzena para outra são normais.`;
  if (last > first) return `Da primeira resposta (${first}) para a última (${last}), atrapalhou mais. Fases difíceis acontecem e não apagam o que você praticou.`;
  return `A primeira e a última resposta ficaram iguais (${last}). Variações de uma quinzena para outra são normais.`;
}
