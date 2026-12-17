import { describe, expect, it } from 'vitest';
import { findExperience } from './experiences';
import { READINGS, findReading, readingForExperience } from './library';
import { MOMENTS, TOOLS, findTool } from './support';

const slug = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const unique = (keys: string[]) => new Set(keys).size === keys.length;

describe('apoio', () => {
  it('8 momentos, cada um com 1 ou 2 ferramentas que existem e um texto que existe', () => {
    expect(MOMENTS).toHaveLength(8);
    expect(unique(MOMENTS.map((m) => m.key))).toBe(true);
    for (const m of MOMENTS) {
      expect(m.key).toMatch(slug);
      expect(m.tools.length).toBeGreaterThanOrEqual(1);
      expect(m.tools.length).toBeLessThanOrEqual(2);
      for (const t of m.tools) expect(findTool(t)).toBeDefined();
      expect(findReading(m.read)).toBeDefined();
    }
  });
  it('ferramentas: ids únicos, até 4 passos, tudo preenchido, todas usadas', () => {
    expect(unique(TOOLS.map((t) => t.key))).toBe(true);
    const used = new Set(MOMENTS.flatMap((m) => m.tools));
    for (const t of TOOLS) {
      expect(t.key).toMatch(slug);
      expect(t.steps.length).toBeGreaterThan(0);
      expect(t.steps.length).toBeLessThanOrEqual(4);
      for (const s of [t.title, t.duration, t.closing, ...t.steps]) expect(s.trim()).not.toBe('');
      expect(used.has(t.key)).toBe(true);
    }
  });
});

describe('biblioteca', () => {
  it('6 textos com ids únicos e parágrafos', () => {
    expect(READINGS).toHaveLength(6);
    expect(unique(READINGS.map((r) => r.key))).toBe(true);
    for (const r of READINGS) {
      expect(r.key).toMatch(slug);
      expect(r.paragraphs.length).toBeGreaterThan(1);
    }
  });
  it('aponta só para experiências que existem, cada uma no máximo uma vez', () => {
    const all = READINGS.flatMap((r) => r.experiences);
    expect(unique(all)).toBe(true);
    for (const k of all) expect(findExperience(k)).toBeDefined();
    expect(readingForExperience('reparar-tres-sons')?.key).toBe('atencao-para-fora');
  });
});
