import { describe, expect, it } from 'vitest';
import { countsAsLived, goalsInputSchema, outcomeInputSchema } from './experiment';

describe('experimento', () => {
  it('"Não rolou hoje" não conta como vivido, mas não é erro', () => {
    expect(countsAsLived('fiz')).toBe(true);
    expect(countsAsLived('fiz-parte')).toBe(true);
    expect(countsAsLived('nao-rolou')).toBe(false);
    expect(countsAsLived('planejada')).toBe(false);
  });

  it('respostas opcionais vazias viram null', () => {
    const r = outcomeInputSchema.parse({
      status: 'fiz',
      happened: '   ',
      takeaway: 'Ninguém reparou.',
    });
    expect(r.happened).toBeNull();
    expect(r.takeaway).toBe('Ninguém reparou.');
  });

  it('recusa texto longo demais', () => {
    expect(outcomeInputSchema.safeParse({ status: 'fiz', takeaway: 'x'.repeat(501) }).success).toBe(
      false,
    );
  });

  it('objetivos: pelo menos 1, sem limite baixo', () => {
    expect(goalsInputSchema.safeParse({ goals: [] }).success).toBe(false);
    expect(
      goalsInputSchema.safeParse({ goals: Array.from({ length: 8 }, (_, i) => `g${i}`) }).success,
    ).toBe(true);
  });
});
