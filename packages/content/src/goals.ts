import type { Pillar } from '@desenvolva/core';

/** Objetivos do onboarding. A pessoa escolhe quantos quiser. O id nunca muda depois de publicado. */
export interface Goal {
  key: string;
  label: string;
  pillar: Pillar;
}

export const GOALS: readonly Goal[] = [
  {
    key: 'menos-opiniao-alheia',
    label: 'Me preocupar menos com o que pensam',
    pillar: 'liberdade',
  },
  { key: 'menos-auto-observacao', label: 'Parar de me observar tanto', pillar: 'liberdade' },
  { key: 'mais-confianca', label: 'Ter mais confiança', pillar: 'confianca' },
  { key: 'mais-espontaneidade', label: 'Ser mais espontâneo', pillar: 'confianca' },
  { key: 'conversar-facil', label: 'Conversar com mais facilidade', pillar: 'confianca' },
  { key: 'menos-autocobranca', label: 'Me cobrar menos', pillar: 'relacao' },
  { key: 'gostar-de-mim', label: 'Gostar mais de mim', pillar: 'relacao' },
  { key: 'agir-inseguro', label: 'Agir mesmo inseguro', pillar: 'confianca' },
];

export function findGoal(key: string): Goal | undefined {
  return GOALS.find((g) => g.key === key);
}
