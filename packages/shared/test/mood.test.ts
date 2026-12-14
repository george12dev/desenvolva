import { describe, expect, it } from "vitest";
import { moodInput, moodLevel, moodTip, moodWeek, moodWeekText, needsSupport, todayMoods, type Mood, type XpTx } from "../src";

const D = 864e5, NOW = Date.UTC(2026, 11, 14, 18); // 15h em São Paulo
const m = (ago: number, anxiety: number, mood: number | null = null, id = String(ago)): Mood => ({ id, ts: NOW - ago, anxiety, mood });

describe("como estou agora", () => {
  it("faixas: 0–3 meta, 4–6 Kit, 7–10 respirar", () => {
    expect([0, 3, 4, 6, 7, 10].map(moodLevel)).toEqual(["baixa", "baixa", "media", "media", "alta", "alta"]);
    expect(moodTip([m(0, 2)], NOW)!.action).toBe("meta");
    expect(moodTip([m(0, 5)], NOW)!.action).toBe("kit");
    expect(moodTip([m(0, 9)], NOW)!.action).toBe("respirar");
    expect(moodTip([], NOW)).toBeNull();
  });

  it("a sugestão usa o registro mais novo, e o humor não muda nada", () => {
    expect(moodTip([m(0, 2, 1), m(3600e3, 9, 5)], NOW)!.action).toBe("meta");
  });

  it("nenhum texto diz que o objetivo é baixar a ansiedade", () => {
    for (const a of [1, 5, 9]) expect(moodTip([m(0, a)], NOW)!.text).not.toMatch(/baixar|diminuir|reduzir/i);
  });

  it("frase de apoio só depois de 3 registros altos seguidos, em até 3 dias", () => {
    expect(needsSupport([m(0, 9), m(1, 8)], NOW)).toBe(false);
    expect(needsSupport([m(0, 9), m(1, 8), m(2, 10)], NOW)).toBe(true);
    expect(needsSupport([m(0, 9), m(1, 8), m(2, 7)], NOW)).toBe(false);
    expect(needsSupport([m(0, 9), m(1, 8), m(4 * D, 10)], NOW)).toBe(false);
    expect(needsSupport([m(0, 2), m(1, 9), m(2, 9), m(3, 9)], NOW)).toBe(false);
    expect(moodTip([m(0, 9), m(1, 8), m(2, 10)], NOW)!.support).toBe(true);
  });

  it("hoje: só os registros do dia, em ordem", () => {
    const xs = todayMoods([m(60e3, 4, null, "b"), m(2 * 3600e3, 6, null, "a"), m(D, 1, null, "ontem")], NOW, "America/Sao_Paulo");
    expect(xs.map(x => x.id)).toEqual(["a", "b"]);
  });

  it("semana: média por dia e práticas do dia, hoje por último", () => {
    const xp = [{ id: "x", ts: NOW - 60e3, src: "act", ref: "a1" }, { id: "y", ts: NOW - 120e3, src: "act", ref: "a1" }, { id: "z", ts: NOW, src: "read", ref: "l" }] as XpTx[];
    const w = moodWeek([m(0, 4), m(60e3, 6), m(2 * D, 2)], xp, NOW, "America/Sao_Paulo");
    expect(w).toHaveLength(7);
    expect(w[6]).toMatchObject({ avg: 5, n: 2, practices: 1 });
    expect(w[4]).toMatchObject({ avg: 2, n: 1, practices: 0 });
    expect(w[5]!.avg).toBeNull();
  });

  it("comparação semanal neutra", () => {
    expect(moodWeekText([], NOW)).toMatch(/Sem registros/);
    expect(moodWeekText([m(0, 4)], NOW)).toMatch(/dá para comparar/);
    const t = moodWeekText([m(0, 4), m(D, 5), m(8 * D, 7)], NOW);
    expect(t).toMatch(/4,5 de 10/);
    expect(t).toMatch(/anterior: 7/);
  });

  it("entrada: ansiedade 0–10, humor 1–5 opcional", () => {
    expect(moodInput.parse({ anxiety: 0 })).toEqual({ anxiety: 0, mood: null });
    expect(moodInput.safeParse({ anxiety: 11 }).success).toBe(false);
    expect(moodInput.safeParse({ anxiety: 5, mood: 0 }).success).toBe(false);
  });
});
