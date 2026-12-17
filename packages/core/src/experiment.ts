import { z } from 'zod';
import { milestoneSchema } from './milestones';
import { PILLARS } from './pillars';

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

/** Começar uma experiência do catálogo ou uma própria. O id vem do aparelho. */
export const newExperimentInputSchema = z.discriminatedUnion('source', [
  z.object({
    id: z.uuid(),
    source: z.literal('catalogo'),
    experienceKey: z.string().min(1).max(80),
    prediction: optionalText(LIMITS.before),
    protection: optionalText(LIMITS.before),
  }),
  z.object({
    id: z.uuid(),
    source: z.literal('registro-livre'),
    title: z.string().trim().min(1).max(LIMITS.title),
    pillar: z.enum(PILLARS).nullish(),
    status: z.enum(['fiz', 'fiz-parte']).default('fiz'),
    happened: optionalText(LIMITS.after),
    takeaway: optionalText(LIMITS.takeaway),
  }),
  z.object({
    id: z.uuid(),
    source: z.literal('propria'),
    title: z.string().trim().min(1).max(LIMITS.title),
    pillar: z.enum(PILLARS).nullish(),
    prediction: optionalText(LIMITS.before),
    protection: optionalText(LIMITS.before),
  }),
]);
export type NewExperimentInput = z.infer<typeof newExperimentInputSchema>;

export const experimentSchema = z.object({
  id: z.string(),
  source: z.enum(EXPERIMENT_SOURCES),
  experienceKey: z.string().nullable(),
  title: z.string(),
  pillar: z.enum(PILLARS).nullable(),
  level: z.enum(LEVELS).nullable(),
  prediction: z.string().nullable(),
  protection: z.string().nullable(),
  status: z.enum(EXPERIMENT_STATUSES),
  happened: z.string().nullable(),
  different: z.string().nullable(),
  takeaway: z.string().nullable(),
  plannedAt: z.string().nullable(),
  outcomeAt: z.string().nullable(),
  createdAt: z.string(),
});
export type Experiment = z.infer<typeof experimentSchema>;

export const outcomeResponseSchema = z.object({
  experiment: experimentSchema,
  /** Marcos alcançados agora (para avisar uma vez só). */
  milestones: z.array(milestoneSchema),
  /** Próxima experiência sugerida (chave do catálogo), ou null. */
  next: z.string().nullable(),
});
export type OutcomeResponse = z.infer<typeof outcomeResponseSchema>;

export const todayResponseSchema = z.object({
  /** O combinado mais recente ainda sem "como foi". */
  pending: experimentSchema.nullable(),
  pendingHeadline: z.string().nullable(),
  focusGoal: z.string().nullable(),
  /** Sugestões do dia (chaves do catálogo), da melhor para a pior. */
  suggestions: z.array(z.string()),
  /** Quantas experiências a pessoa já viveu (fez ou fez uma parte). */
  livedCount: z.number().int(),
});
export type TodayResponse = z.infer<typeof todayResponseSchema>;

export const LEVEL_NAMES: Record<Level, string> = {
  leve: 'Leve',
  medio: 'Médio',
  ousado: 'Mais ousado',
};

export const historyPageSchema = z.object({
  items: z.array(experimentSchema),
  /** Passe em `?antes=` para a próxima página; null quando acabou. */
  nextCursor: z.string().nullable(),
});
export type HistoryPage = z.infer<typeof historyPageSchema>;

export const progressResponseSchema = z.object({
  livedCount: z.number().int(),
  byPillar: z.record(z.enum(PILLARS), z.number().int()),
  milestones: z.array(milestoneSchema),
  /** Últimos aprendizados anotados ("O que você leva disso?"). */
  takeaways: z.array(z.object({ id: z.string(), title: z.string(), text: z.string() })),
});
export type ProgressResponse = z.infer<typeof progressResponseSchema>;
