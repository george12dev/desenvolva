import { describe, expect, it } from 'vitest';
import { milestoneLabel, milestonesReached } from './milestones';

describe('marcos', () => {
  it('nada antes de viver algo; "não rolou" não conta', () => {
    expect(milestonesReached([])).toEqual([]);
    expect(milestonesReached([{ experienceKey: 'a', status: 'nao-rolou' }])).toEqual([]);
    expect(milestonesReached([{ experienceKey: 'a', status: 'planejada' }])).toEqual([]);
  });
  it('primeira experiência e primeira vez de cada uma do catálogo', () => {
    const r = milestonesReached([
      { experienceKey: 'a', status: 'fiz' },
      { experienceKey: 'a', status: 'fiz-parte' },
      { experienceKey: null, status: 'fiz' },
    ]);
    expect(r).toEqual(['primeira-experiencia', 'primeira-vez:a']);
  });
  it('contagens de vividas', () => {
    const h = Array.from({ length: 10 }, () => ({ experienceKey: null, status: 'fiz' as const }));
    expect(milestonesReached(h)).toEqual(['primeira-experiencia', 'vividas-5', 'vividas-10']);
  });
  it('textos', () => {
    const t = (k: string) => (k === 'dancar' ? 'Dançar um pouco' : undefined);
    expect(milestoneLabel('primeira-vez:dancar', t)).toBe('Primeira vez: dançar um pouco');
    expect(milestoneLabel('vividas-10', t)).toBe('10 experiências vividas');
    expect(milestoneLabel('primeira-experiencia', t)).toBe('Sua primeira experiência vivida');
  });
});
