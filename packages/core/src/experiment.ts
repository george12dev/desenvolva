import { z } from 'zod';

export const EXPERIMENT_SOURCES = ['catalogo', 'propria', 'registro-livre'] as const;
export const EXPERIMENT_STATUSES = ['planejada', 'fiz', 'fiz-parte', 'nao-rolou'] as const;
export const OUTCOME_STATUSES = ['fiz', 'fiz-parte', 'nao-rolou'] as const;
export const LEVELS = ['leve', 'medio', 'ousado'] as const;

export type ExperimentSource = (typeof EXPERIMENT_SOURCES)[number];
export type ExperimentStatus = (typeof EXPERIMENT_STATUSES)[number];
export type OutcomeStatus = (typeof OUTCOME_STATUSES)[number];
export type Level = (typeof LEVELS)[number];

/** Limites de tamanho dos textos livres (caracteres). */
export const LIMITS = { title: 120, before: 500, after: 1000, takeaway: 500 } as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => (s.length === 0 ? null : s))
    .nullish();

/** "Viver" uma experiência: conta para a evolução quando a pessoa fez, inteira ou em parte. */
export function countsAsLived(status: ExperimentStatus): boolean {
  return status === 'fiz' || status === 'fiz-parte';
}

export const goalsInputSchema = z.object({
  goals: z.array(z.string().min(1).max(60)).min(1).max(20),
});

export const consentInputSchema = z.object({ version: z.number().int().positive() });

export const outcomeInputSchema = z.object({
  status: z.enum(OUTCOME_STATUSES),
  happened: optionalText(LIMITS.after),
  different: optionalText(LIMITS.after),
  takeaway: optionalText(LIMITS.takeaway),
});
export type OutcomeInput = z.infer<typeof outcomeInputSchema>;
