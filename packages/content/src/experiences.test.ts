import { describe, expect, it } from 'vitest';
import { LEVELS, PILLARS } from '@desenvolva/core';
import { EXPERIENCES, findExperience } from './experiences';
import { GOALS, findGoal } from './goals';

describe('experiências', () => {
  it('têm ids únicos em minúsculas com hífen', () => {
    const keys = EXPERIENCES.map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  it('são 8 por pilar', () => {
    for (const p of PILLARS) expect(EXPERIENCES.filter((e) => e.pillar === p)).toHaveLength(8);
  });
  it('têm todos os campos preenchidos e no máximo 3 passos', () => {
    for (const e of EXPERIENCES) {
      expect(LEVELS).toContain(e.level);
      expect(e.title.length).toBeLessThanOrEqual(120);
      for (const t of [e.title, e.duration, e.where, e.purpose, e.cue])
        expect(t.trim()).not.toBe('');
      expect(e.steps.length).toBeGreaterThan(0);
      expect(e.steps.length).toBeLessThanOrEqual(3);
      expect(e.goals.length).toBeGreaterThan(0);
      for (const g of e.goals) expect(findGoal(g)).toBeDefined();
    }
  });
  it('todo objetivo tem pelo menos 3 experiências', () => {
    for (const g of GOALS) {
      expect(EXPERIENCES.filter((e) => e.goals.includes(g.key)).length).toBeGreaterThanOrEqual(3);
    }
  });
  it('encontra por id', () => {
    expect(findExperience('falar-uma-vez')?.pillar).toBe('confianca');
    expect(findExperience('nao-existe')).toBeUndefined();
  });
});
