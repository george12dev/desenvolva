/** Os três pilares do Desenvolva. Organizam o conteúdo por trás; a pessoa pensa em situações. */
export const PILLARS = ['liberdade', 'confianca', 'relacao'] as const;
export type Pillar = (typeof PILLARS)[number];

export const PILLAR_NAMES: Record<Pillar, string> = {
  liberdade: 'Liberdade para ser você',
  confianca: 'Confiança e espontaneidade',
  relacao: 'Relação consigo mesmo',
};

export function isPillar(value: unknown): value is Pillar {
  return typeof value === 'string' && (PILLARS as readonly string[]).includes(value);
}
