import { describe, expect, it } from "vitest";
import { KIT_MOMENTS, KIT_SITUATIONS, SKILLS } from "../src";

describe("Kit de bolso", () => {
  it("cada técnica aparece em exatamente um momento", () => {
    const ids = KIT_MOMENTS.flatMap(m => m.skills);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(SKILLS.map(s => s.id).sort());
  });
});

describe("Kit de bolso: situações e exemplos", () => {
  const ids = new Set(SKILLS.map(s => s.id));
  it("tem 12 situações, cada uma com 3 passos, frases e técnicas que existem", () => {
    expect(KIT_SITUATIONS).toHaveLength(12);
    expect(new Set(KIT_SITUATIONS.map(s => s.id)).size).toBe(12);
    for (const s of KIT_SITUATIONS) {
      expect(s.steps).toHaveLength(3);
      expect(s.phrases.length).toBeGreaterThanOrEqual(2);
      expect(s.skills.length).toBeGreaterThan(0);
      for (const k of s.skills) expect(ids.has(k), `${s.id}: ${k}`).toBe(true);
    }
  });
  it("cada técnica tem 3 exemplos, o primeiro é o exemplo curto", () => {
    for (const s of SKILLS) {
      expect(s.examples).toHaveLength(3);
      expect(s.examples[0]).toBe(s.example);
    }
  });
});
