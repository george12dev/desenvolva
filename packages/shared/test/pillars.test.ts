import { describe, expect, it } from "vitest";
import { buildContent, LESSON_PILLAR, MODULE_PILLAR, PILLARS, pillarOfActivity, pillarOfTrail, TAGLINE, TRAILS, TRAIL_PILLAR } from "../src";

describe("Três pilares", () => {
  const content = buildContent(null);
  it("são três, na ordem 1, 2, 3", () => {
    expect(PILLARS.map(p => p.n)).toEqual([1, 2, 3]);
    expect(TAGLINE).toBe("Menos preocupação. Mais vida.");
  });
  it("cada pilar tem tarefas", () => {
    for (const p of PILLARS) expect(content.activities.some(a => pillarOfActivity(a) === p.id)).toBe(true);
  });
  it("todo módulo tem pilar ou é apoio", () => {
    for (const a of content.activities) expect(a.module in MODULE_PILLAR).toBe(true);
  });
  it("o olhar é do Pilar 1, conversa do 2 e autoestima do 3", () => {
    expect(MODULE_PILLAR.A).toBe("liberdade");
    expect(MODULE_PILLAR.G).toBe("confianca");
    expect(MODULE_PILLAR.D).toBe("consigo");
  });
  it("trilhas e lições do mapa existem", () => {
    for (const id of Object.keys(TRAIL_PILLAR)) expect(TRAILS.some(t => t.id === id)).toBe(true);
    for (const id of Object.keys(LESSON_PILLAR)) expect(content.lessons.some(l => l.id === id)).toBe(true);
    expect(pillarOfTrail("desacelerar-e-dormir")).toBeNull();
  });
});
