import { describe, expect, it } from 'vitest';
import type { CatalogItem, HistoryItem } from './today';
import { dayNumber, focusGoal, nextStep, pendingHeadline, suggestions } from './today';

const catalog: CatalogItem[] = [
  { key: 'a-leve', pillar: 'liberdade', level: 'leve', goals: ['g1'] },
  { key: 'a-medio', pillar: 'liberdade', level: 'medio', goals: ['g1'] },
  { key: 'a-ousado', pillar: 'liberdade', level: 'ousado', goals: ['g1'] },
  { key: 'b-leve', pillar: 'confianca', level: 'leve', goals: ['g2'] },
  { key: 'b-medio', pillar: 'confianca', level: 'medio', goals: ['g2'] },
  { key: 'c-leve', pillar: 'relacao', level: 'leve', goals: ['g3'] },
];
const at = new Date('2026-12-17T12:00:00Z');
const day = dayNumber(at, 'America/Sao_Paulo');
const lived = (key: string, when = at): HistoryItem => ({
  experienceKey: key,
  status: 'fiz',
  at: when,
});

describe('dia local', () => {
  it('muda à meia-noite do fuso da pessoa', () => {
    const late = new Date('2026-12-18T02:30:00Z'); // 23h30 em São Paulo
    expect(dayNumber(late, 'America/Sao_Paulo')).toBe(day);
    expect(dayNumber(late, 'UTC')).toBe(day + 1);
  });
});

describe('objetivo em foco', () => {
  it('alterna entre todos os objetivos, um por dia, sem limite', () => {
    const goals = ['g3', 'g1', 'g2', 'g4'];
    const seen = new Set([0, 1, 2, 3].map((i) => focusGoal(goals, day + i)));
    expect(seen.size).toBe(4);
    expect(focusGoal([], day)).toBeNull();
  });
});

describe('sugestões', () => {
  it('começa pelo objetivo em foco e pelas leves para quem está começando', () => {
    const list = suggestions({ catalog, goals: ['g1'], history: [], day });
    expect(list[0]).toBe('a-leve');
    expect(list.slice(0, 3)).toEqual(['a-leve', 'a-medio', 'a-ousado']);
  });
  it('deixa para depois o que foi vivido nos últimos 7 dias', () => {
    const history = [lived('a-leve'), lived('b-leve'), lived('c-leve')];
    const list = suggestions({ catalog, goals: ['g1'], history, day });
    expect(list.indexOf('a-leve')).toBeGreaterThan(list.indexOf('a-medio'));
  });
  it('não sugere o que já está combinado', () => {
    const history: HistoryItem[] = [{ experienceKey: 'a-leve', status: 'planejada', at }];
    expect(suggestions({ catalog, goals: ['g1'], history, day })).not.toContain('a-leve');
  });
  it('é estável no mesmo dia', () => {
    const args = { catalog, goals: ['g1', 'g2'], history: [], day };
    expect(suggestions(args)).toEqual(suggestions(args));
  });
});

describe('próximo passo', () => {
  const cur = { key: 'a-leve', pillar: 'liberdade' as const, level: 'leve' as const };
  it('um pouco mais ousado depois de "fiz"', () => {
    expect(nextStep(catalog, cur, 'fiz', 1)).toBe('a-medio');
  });
  it('mesmo tamanho depois de "fiz uma parte", nunca a mesma', () => {
    expect(nextStep(catalog, { ...cur, key: 'a-medio', level: 'medio' }, 'fiz-parte', 1)).not.toBe(
      'a-medio',
    );
  });
  it('mais leve depois de "não rolou"', () => {
    const r = nextStep(
      catalog,
      { key: 'a-ousado', pillar: 'liberdade', level: 'ousado' },
      'nao-rolou',
      1,
    );
    expect(r).toBe('a-medio');
  });
});

describe('frase do combinado', () => {
  const tz = 'America/Sao_Paulo';
  it('fala de hoje, de ontem ou de outro dia', () => {
    const planned = new Date('2026-12-16T15:00:00Z');
    expect(pendingHeadline('Falar uma vez na reunião', planned, planned, tz)).toBe(
      'Combinado para hoje: falar uma vez na reunião.',
    );
    expect(pendingHeadline('Falar uma vez na reunião', planned, at, tz)).toBe(
      'Ontem você ia falar uma vez na reunião.',
    );
    expect(pendingHeadline('Dançar', planned, new Date('2026-12-20T15:00:00Z'), tz)).toBe(
      'Você ia dançar.',
    );
  });
});
