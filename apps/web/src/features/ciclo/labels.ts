import { LEVEL_NAMES, PILLAR_NAMES, type Level, type Pillar } from '@desenvolva/core';
import type { Experience } from '@desenvolva/content';

export const pillarName = (p: Pillar | null) => (p ? PILLAR_NAMES[p] : null);
export const levelName = (l: Level | null) => (l ? LEVEL_NAMES[l] : null);

/** "Leve · 1 minuto · fila, mercado" */
export const metaLine = (e: Experience) => [LEVEL_NAMES[e.level], e.duration, e.where].join(' · ');
