import { describe, expect, it } from 'vitest';
import { TABS, isActive } from './tabs';

describe('abas', () => {
  it('são as 4 da Fase 2, nesta ordem', () => {
    expect(TABS.map((t) => t.label)).toEqual(['Hoje', 'Experiências', 'Apoio', 'Você']);
  });
  it('marcam a aba certa, com ou sem barra no fim', () => {
    expect(isActive('/hoje', '/hoje/')).toBe(true);
    expect(isActive('/experiencias/reparar-sons/', '/experiencias/')).toBe(true);
    expect(isActive('/apoio/', '/hoje/')).toBe(false);
  });
});
