import { describe, expect, it } from "vitest";
import { checkinDue, checkinTrend, nextCheckin } from "../src";

const D = 864e5, NOW = Date.UTC(2026, 11, 12, 15);

describe("pergunta da quinzena", () => {
  it("não aparece no primeiro dia; depois, a cada 14 dias", () => {
    expect(checkinDue([], NOW - 3600e3, NOW)).toBe(false);
    expect(checkinDue([], NOW - 2 * D, NOW)).toBe(true);
    expect(checkinDue([{ id: "a", ts: NOW - 13 * D, score: 5 }], 0, NOW)).toBe(false);
    expect(checkinDue([{ id: "a", ts: NOW - 14 * D, score: 5 }], 0, NOW)).toBe(true);
    expect(nextCheckin([{ id: "a", ts: NOW, score: 5 }], 0)).toBe(NOW + 14 * D);
  });
  it("'Agora não' só adia", () => {
    expect(checkinDue([], 0, NOW, NOW + D)).toBe(false);
    expect(checkinDue([], 0, NOW + 2 * D, NOW + D)).toBe(true);
  });
  it("o texto descreve sem cobrar nem premiar", () => {
    expect(checkinTrend([])).toMatch(/Ainda sem respostas/);
    const t = checkinTrend([{ id: "a", ts: 1, score: 8 }, { id: "b", ts: 2, score: 5 }]);
    expect(t).toMatch(/atrapalhou menos/);
    expect(checkinTrend([{ id: "a", ts: 1, score: 3 }, { id: "b", ts: 2, score: 7 }])).toMatch(/não apagam/);
    expect(t).not.toMatch(/XP|parabéns|falhou/i);
  });
});
