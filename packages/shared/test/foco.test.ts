import { describe, expect, it } from "vitest";
import { buildContent, focusContent, FOCUS_MODULES, FOCUS_LESSONS, FOCUS_TRAILS } from "../src";

describe("Meu foco: autoestima e confiança", () => {
  const content = buildContent(null);
  const f = focusContent(content);
  it("tarefas só dos módulos do foco, sem o olhar (A)", () => {
    expect(f.activities.every(a => FOCUS_MODULES.includes(a.module))).toBe(true);
    expect(f.activities.some(a => a.module === "A")).toBe(false);
    expect(f.activities.some(a => a.module === "D")).toBe(true);
    expect(f.activities.some(a => a.module === "H")).toBe(false);
  });
  it("desafio do olhar escolhido na escada continua valendo", () => {
    const a = content.activities.find(x => x.module === "A")!;
    expect(focusContent(content, [a.id]).activities.some(x => x.id === a.id)).toBe(true);
  });
  it("lições do foco (sem as do olhar) e todos os textos estoicos", () => {
    expect(f.lessons.map(l => l.id).sort()).toEqual([...FOCUS_LESSONS].sort());
    expect(f.lessons.some(l => l.module === "A")).toBe(false);
    expect(f.stoic.length).toBe(content.stoic.length);
  });
  it("o olhar fica na trilha", () => {
    expect(FOCUS_TRAILS[0]).toBe("olhar-livre");
    expect(FOCUS_TRAILS).toContain("ser-mais-gentil-comigo");
  });
  it("não apaga nada do conteúdo original", () => {
    expect(content.activities.length).toBeGreaterThan(f.activities.length);
  });
});
