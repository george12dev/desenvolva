import { z } from 'zod';
import type { ExperimentStatus } from './experiment';

/**
 * Marcos celebram a AÇÃO (primeira vez, quantas vividas), nunca a intensidade do medo.
 * Sem pontos, sem nível, sem sequência de dias.
 */
export const LIVED_COUNTS = [5, 10, 25, 50] as const;

export interface LivedEvent {
  experienceKey: string | null;
  status: ExperimentStatus;
}

/** Chaves de marco que este histórico alcança (já vivido = fez ou fez uma parte). */
export function milestonesReached(history: readonly LivedEvent[]): string[] {
  const lived = history.filter((h) => h.status === 'fiz' || h.status === 'fiz-parte');
  const keys: string[] = [];
  if (lived.length >= 1) keys.push('primeira-experiencia');
  for (const n of LIVED_COUNTS) if (lived.length >= n) keys.push(`vividas-${n}`);
  for (const key of new Set(lived.map((h) => h.experienceKey))) {
    if (key) keys.push(`primeira-vez:${key}`);
  }
  return keys;
}

/** Texto do marco. `titleOf` traduz a chave da experiência no título. */
export function milestoneLabel(key: string, titleOf: (k: string) => string | undefined): string {
  if (key === 'primeira-experiencia') return 'Sua primeira experiência vivida';
  const count = /^vividas-(\d+)$/.exec(key);
  if (count) return `${count[1]} experiências vividas`;
  if (key.startsWith('primeira-vez:')) {
    const title = titleOf(key.slice('primeira-vez:'.length));
    if (title) return `Primeira vez: ${title.charAt(0).toLowerCase()}${title.slice(1)}`;
  }
  return 'Um marco seu';
}

export const milestoneSchema = z.object({
  key: z.string(),
  label: z.string(),
  achievedAt: z.string(),
});
export type Milestone = z.infer<typeof milestoneSchema>;
