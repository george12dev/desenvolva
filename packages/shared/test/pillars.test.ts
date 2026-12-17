import { describe, expect, it } from "vitest";
import { actionProofs, pillarActions, buildContent, chosenPillars, isChallenge, LESSON_PILLAR, MODULE_PILLAR, PILLARS, pillarContent, pillarOfActivity, pillarOfTrail, TAGLINE, TRAILS, TRAIL_PILLAR, trailRank } from "../src";

const content = buildContent(null);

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

describe("pilares escolhidos (docs/specs/pilares-escolhidos.md)", () => {
  it("sem escolha vale 2 e 3; com Meu foco desligado, os três; ids estranhos caem fora", () => {
    expect(chosenPillars(null)).toEqual(["confianca", "consigo"]);
    expect(chosenPillars([], true)).toEqual(["liberdade", "confianca", "consigo"]);
    expect(chosenPillars(["consigo", "x", "liberdade"])).toEqual(["liberdade", "consigo"]);
  });
  it("o Hoje sugere os pilares escolhidos mais o apoio B, C e F", () => {
    const only1 = pillarContent(content, ["liberdade"]);
    const mods = new Set(only1.activities.map(a => a.module));
    expect([...mods].sort()).toEqual(["A", "B", "C", "F"]);
    expect(only1.lessons.some(l => l.id === "l10")).toBe(false);
    expect(pillarContent(content, ["liberdade"], ["d14"]).activities.some(a => a.id === "d14")).toBe(true);
  });
  it("4 desafios novos de confiança realista no pilar 3, na escada", () => {
    for (const id of ["d14", "d15", "d16", "d17"]) {
      const a = content.activities.find(x => x.id === id)!;
      expect(a.challenge).toBe(true);
      expect(pillarOfActivity(a)).toBe("consigo");
      expect(isChallenge(content, id)).toBe(true);
    }
  });
  it("Olhar livre primeiro, depois as trilhas dos pilares escolhidos", () => {
    expect(trailRank("olhar-livre", ["confianca"])).toBe(0);
    expect(trailRank("puxar-conversa", ["confianca"])).toBe(1);
    expect(trailRank("sair-da-cabeca", ["confianca"])).toBe(2);
  });
});

describe("provas do que você fez", () => {
  it("junta experimentos concluídos e desafios feitos, sem repetir o desafio feito como experimento", () => {
    const exp = (id: string, ts: number, extra = {}) => ({ id, ts, status: "concluido", situation: "Academia", doneTs: ts, learning: "Ninguém reparou", facts: "", activityId: null, ...extra }) as never;
    const comp = (id: string, ts: number, activityId: string) => ({ id, ts, activityId, note: "", safety: false, repeat: false }) as never;
    const p = actionProofs({
      experiments: [exp("e1", 1000), exp("e2", 5000, { activityId: "d14" }), { ...(exp("e3", 9000) as object), status: "planejado" } as never],
      completions: [comp("c1", 2000, "d15"), comp("c2", 5000, "d14"), comp("c3", 3000, "b1")]
    }, content);
    expect(p.map(x => x.id)).toEqual(["e2", "c1", "e1"]);
    expect(p[1]!.text).toBe("Responder sem explicar demais");
  });
});

describe("ações por pilar na Evolução", () => {
  it("conta tarefas e experimentos vindos de desafio, por pilar; o resto é apoio", () => {
    const r = pillarActions({
      completions: [{ activityId: "a18" }, { activityId: "d14" }, { activityId: "d14" }, { activityId: "b1" }],
      experiments: [{ status: "concluido", activityId: "e10" }, { status: "planejado", activityId: "e10" }, { status: "concluido", activityId: null }]
    }, content);
    expect(r).toEqual({ liberdade: 1, confianca: 1, consigo: 2 });
  });
});
