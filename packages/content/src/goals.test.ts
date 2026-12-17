import { describe, expect, it } from 'vitest';
import { isPillar } from '@desenvolva/core';
import { GOALS, findGoal } from './goals';

describe('objetivos', () => {
  it('têm ids únicos em minúsculas com hífen', () => {
    const keys = GOALS.map((g) => g.key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const k of keys) expect(k).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  it('apontam para um pilar válido e têm texto', () => {
    for (const g of GOALS) {
      expect(isPillar(g.pillar)).toBe(true);
      expect(g.label.trim().length).toBeGreaterThan(0);
    }
  });
  it('cobrem os três pilares', () => {
    expect(new Set(GOALS.map((g) => g.pillar)).size).toBe(3);
  });
  it('encontra por id', () => {
    expect(findGoal('mais-confianca')?.pillar).toBe('confianca');
    expect(findGoal('nao-existe')).toBeUndefined();
  });
});
