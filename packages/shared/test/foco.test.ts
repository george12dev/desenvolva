import { describe, expect, it } from "vitest";
import { buildContent, focusContent, FOCUS_MODULES, FOCUS_LESSONS, challenges } from "../src";

describe("Meu foco", () => {
  const content = buildContent(null);
  const f = focusContent(content);
  it("tarefas só dos módulos do foco, mais todos os desafios", () => {
    expect(f.activities.every(a => FOCUS_MODULES.includes(a.module) || a.challenge)).toBe(true);
    expect(challenges(f).length).toBe(challenges(content).length);
    expect(f.activities.some(a => a.module === "H")).toBe(false);
  });
  it("lições do foco e todos os textos estoicos", () => {
    expect(f.lessons.map(l => l.id).sort()).toEqual([...FOCUS_LESSONS].sort());
    expect(f.stoic.length).toBe(content.stoic.length);
  });
  it("não apaga nada do conteúdo original", () => {
    expect(content.activities.length).toBeGreaterThan(f.activities.length);
  });
});
