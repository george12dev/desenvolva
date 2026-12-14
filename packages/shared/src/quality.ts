/* "Uma qualidade sua": uma pergunta curta por dia no Hoje; a resposta vai para o Inventário de Valor.
   Perguntas pedem algo real (algo que você fez, ouviu ou usou), nunca elogio vazio, e não dependem de
   "ontem" para funcionar num dia ruim. Spec: docs/specs/qualidade-do-dia.md */
import { dayNumber } from "./day-plan";
import { dayKey } from "./rules";
import type { UserState } from "./types";

export interface QualityPrompt {
  /** pergunta do dia */
  q: string;
  /** exemplo que aparece no campo */
  hint: string;
  /** categoria do Inventário de Valor onde a resposta fica */
  cat: string;
}

export const QUALITY_PROMPTS: QualityPrompt[] = [
  { q: "O que você fez recentemente que mostra uma qualidade sua?", hint: "Ex.: ajudei alguém com uma dúvida", cat: "atitudes" },
  { q: "Que qualidade alguém já reconheceu em você?", hint: "Ex.: dizem que eu escuto bem", cat: "qualidades" },
  { q: "Que qualidade sua apareceu esta semana, mesmo pequena?", hint: "Ex.: paciência na fila do mercado", cat: "qualidades" },
  { q: "Em que momento recente você se respeitou?", hint: "Ex.: disse não a algo que não queria", cat: "autorrespeito" },
  { q: "O que você faz bem e quase não percebe?", hint: "Ex.: lembro do que me contam", cat: "alem" },
  { q: "Que coisa você já enfrentou, mesmo com medo?", hint: "Ex.: fui a uma entrevista nervoso", cat: "conquistas" },
  { q: "Que valor seu apareceu em algo que você fez?", hint: "Ex.: falei a verdade com jeito", cat: "valores" }
];

/** Para quem trava: toque e o campo se preenche. Qualidades comuns, nenhuma ligada a aparência ou aprovação. */
export const QUALITY_WORDS = [
  "Paciência", "Gentileza", "Persistência", "Honestidade", "Curiosidade", "Saber ouvir",
  "Cuidado com os outros", "Coragem", "Responsabilidade", "Bom humor", "Criatividade", "Calma"
];

/** Pergunta do dia: a mesma o dia todo, muda no dia seguinte. */
export const qualityOfDay = (now: number, tz?: string): QualityPrompt =>
  QUALITY_PROMPTS[((dayNumber(now, tz) % QUALITY_PROMPTS.length) + QUALITY_PROMPTS.length) % QUALITY_PROMPTS.length];

/** Já tem algo novo no Inventário de Valor hoje? Então a pergunta do dia já foi respondida. */
export function qualityAnsweredToday(s: Pick<UserState, "inventory" | "profile">, now = Date.now()): boolean {
  const today = dayKey(now, s.profile.timezone);
  return s.inventory.some(i => dayKey(i.ts, s.profile.timezone) === today);
}

/** Uma frase antiga da pessoa (de antes de hoje), estável no dia, para ler de volta. */
export function qualityMemory(s: Pick<UserState, "inventory" | "profile">, now = Date.now()): string | null {
  const today = dayKey(now, s.profile.timezone);
  const old = s.inventory.filter(i => dayKey(i.ts, s.profile.timezone) !== today).sort((a, b) => a.ts - b.ts);
  if (!old.length) return null;
  return old[dayNumber(now, s.profile.timezone) % old.length]!.text;
}

/** Texto do lembrete fora do app. */
export const qualityReminder = (p: QualityPrompt) => ({ title: "Uma qualidade sua", body: `${p.q} Uma frase basta, quando quiser.` });
