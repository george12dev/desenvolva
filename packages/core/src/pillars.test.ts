import { describe, expect, it } from 'vitest';
import { PILLAR_NAMES, PILLARS, isPillar } from './pillars';
import { ERROR_CODES, ERROR_STATUS, errorBodySchema } from './errors';

describe('pilares', () => {
  it('tem exatamente três, cada um com nome', () => {
    expect(PILLARS).toHaveLength(3);
    for (const p of PILLARS) expect(PILLAR_NAMES[p].length).toBeGreaterThan(0);
  });
  it('reconhece só ids válidos', () => {
    expect(isPillar('liberdade')).toBe(true);
    expect(isPillar('outro')).toBe(false);
    expect(isPillar(1)).toBe(false);
  });
});

describe('erros', () => {
  it('todo código tem status HTTP', () => {
    for (const c of ERROR_CODES) expect(ERROR_STATUS[c]).toBeGreaterThanOrEqual(400);
  });
  it('valida o formato do corpo de erro', () => {
    expect(errorBodySchema.safeParse({ error: { code: 'validation', message: 'x' } }).success).toBe(
      true,
    );
    expect(errorBodySchema.safeParse({ error: { code: 'outro', message: 'x' } }).success).toBe(
      false,
    );
  });
});
