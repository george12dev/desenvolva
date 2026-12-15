import { describe, expect, it } from "vitest";
import { outsideTip, DAILY_HABITS, FEAR_OPTIONS, habitOptions, habitTry, isHabitTest, isOuting, OUTING_TRY, pocketCards, POCKET_CARDS_MAX } from "../src/pocket-cards";
import { suggestMonsters } from "../src/rpg-monsters";
import { SEED } from "../src/seed";
import { TRAILS } from "../src/trilhas";
import type { Experiment } from "../src/types";

const exp = (o: Partial<Experiment>): Experiment => ({
  id: "e", ts: 1, status: "concluido", situation: "Fila do mercado", prediction: "Vão reparar que estou nervoso", beliefBefore: null, useBelief: false,
  safety: ["Ficar no celular"], tryBehavior: habitTry("Ficar no celular"), plan: "", diff: 1, doneTs: 10, facts: "", interp: "", happened: "nao",
  beliefAfter: null, learning: "Ninguém reparou; deu para esperar sem o celular.", safetyDropped: true, planDay: null, ...o
});
const th = (id: string, ts: number, thought: string, response: string) => ({ id, ts, monsterId: "", thought, response, kind: "visao" as const });

describe("teste de hábito de proteção", () => {
  it("é reconhecido pelo formato, e um experimento comum não", () => {
    expect(isHabitTest(exp({}))).toBe(true);
    expect(isHabitTest(exp({ tryBehavior: "Não ficar no celular" }))).toBe(false);
    expect(isHabitTest(exp({ safety: ["A", "B"], tryBehavior: habitTry("A") }))).toBe(false);
  });
});

describe("cartões de bolso", () => {
  it("teste concluído com aprendizado vira cartão testado; pensamento com resposta vira cartão", () => {
    const cards = pocketCards({ experiments: [exp({})], rpg: { thoughts: [th("t1", 5, "Todo mundo está olhando", "Cada um está na sua")] } });
    expect(cards.map(c => [c.front, c.back, c.tested])).toEqual([
      ["Vão reparar que estou nervoso", "Ninguém reparou; deu para esperar sem o celular.", true],
      ["Todo mundo está olhando", "Cada um está na sua", false]
    ]);
  });
  it("deixa de fora o que não tem os dois lados ou não foi concluído", () => {
    const cards = pocketCards({
      experiments: [exp({ learning: "" }), exp({ id: "p", status: "planejado", doneTs: null })],
      rpg: { thoughts: [th("t", 1, "Algo", ""), th("u", 2, "", "Resposta")] }
    });
    expect(cards).toEqual([]);
  });
  it("testados primeiro, mais novos antes, no máximo 12", () => {
    const thoughts = Array.from({ length: 20 }, (_, i) => th("t" + i, 100 + i, "p" + i, "r" + i));
    const cards = pocketCards({ experiments: [exp({ doneTs: 1 })], rpg: { thoughts } });
    expect(cards).toHaveLength(POCKET_CARDS_MAX);
    expect(cards[0]!.tested).toBe(true);
    expect(cards[1]!.front).toBe("p19");
  });
});

describe("atenção dentro e fora", () => {
  const a = SEED.ACTIVITIES.find(x => x.id === "a17")!;
  it("existe na área Atenção, compara as duas partes e não força contato visual", () => {
    expect(a.module).toBe("A");
    expect(a.steps.join(" ")).toMatch(/Compare/);
    expect([a.name, a.desc, a.goal, ...a.steps].join(" ").toLowerCase()).not.toMatch(/olhos? nos olhos|contato visual|encar/);
  });
  it("está na trilha Sair do modo vigia", () => {
    const t = TRAILS.find(x => x.id === "sair-do-modo-vigia")!;
    const ids = t.stages.flatMap(s => s.steps).flatMap(s => ("ids" in s.cond ? s.cond.ids ?? [] : []));
    expect(ids).toContain("a17");
  });
});

/* docs/specs/perguntas-simples-experimento.md */
describe("FEAR_OPTIONS", () => {
  it("tem até 6 opções curtas, sem jargão", () => {
    expect(FEAR_OPTIONS.length).toBeGreaterThan(0);
    expect(FEAR_OPTIONS.length).toBeLessThanOrEqual(6);
    for (const f of FEAR_OPTIONS) {
      expect(f.length).toBeLessThanOrEqual(32);
      expect(f).not.toMatch(/previs|prev[êe]|crença/i);
    }
  });
});

describe("hábitos do dia a dia e saídas (habitos-do-dia-a-dia.md)", () => {
  it("põe os seus hábitos mais registrados primeiro, depois os do dia a dia, sem repetir", () => {
    const o = habitOptions([{ safety: ["Falar mais baixo", "Ficar no celular"] }, { safety: ["Ficar no celular"] }], ["Ficar no celular", "Ensaiar frases"]);
    expect(o.slice(0, 2)).toEqual(["Ficar no celular", "Falar mais baixo"]);
    for (const h of DAILY_HABITS) expect(o).toContain(h);
    expect(o).toContain("Ensaiar frases");
    expect(new Set(o.map(x => x.toLowerCase())).size).toBe(o.length);
  });
  it("tem o medo de estarem olhando", () => {
    expect(FEAR_OPTIONS).toContain("Vão ficar me olhando");
  });
  it("sugere o Holofote para quem acha que estão observando", () => {
    expect(suggestMonsters("acho que podem estar me observando").map(m => m.id)).toContain("holofote");
    expect(suggestMonsters("parece que todos vão me olhar").map(m => m.id)).toContain("holofote");
  });
  it("reconhece um relato de saída, que não é teste de hábito", () => {
    const e = exp({ safety: ["Escanear o lugar", "Falar mais baixo"], tryBehavior: OUTING_TRY, safetyDropped: false });
    expect(isOuting(e)).toBe(true);
    expect(isHabitTest(e)).toBe(false);
    expect(isOuting(exp({}))).toBe(false);
  });
});

describe("próximo passo depois de uma saída", () => {
  it("dá uma ação para fora para cada hábito do dia a dia e uma padrão", () => {
    for (const h of DAILY_HABITS) expect(outsideTip(h)).not.toBe(outsideTip("qualquer coisa"));
    expect(outsideTip("Falar mais baixo")).toMatch(/volume normal/);
  });
  it("se o medo é de estarem olhando, sugere conferir quantos olham de verdade", () => {
    expect(outsideTip("Falar mais baixo", "Vão ficar me olhando")).toMatch(/quantas pessoas/);
  });
});
