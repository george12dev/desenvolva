import { describe, expect, it } from "vitest";
import { asksWatch, watchSeries, watchTrend } from "../src";
import type { Completion } from "../src";

const c = (ts: number, watch?: number | null): Completion => ({ id: `c${ts}`, ts, activityId: "a18", note: "", safety: false, repeat: false, watch });

describe("quanto você ficou se vigiando (docs/specs/quanto-me-vigiei.md)", () => {
  it("a pergunta está desligada (docs/specs/simplificar.md); o histórico continua", () => {
    expect(asksWatch({ module: "A" })).toBe(false);
    expect(asksWatch({ module: "E" })).toBe(false);
  });
  it("a linha ignora quem não respondeu e vem em ordem", () => {
    expect(watchSeries([c(3, 4), c(1, 8), c(2, null), c(4)]).map(x => x.value)).toEqual([8, 4]);
  });
  it("a frase compara o começo com agora, sem cobrar", () => {
    expect(watchTrend([])).toMatch(/Ainda sem respostas/);
    expect(watchTrend([c(1, 8), c(2, 7)])).toMatch(/mais algumas respostas/);
    expect(watchTrend([c(1, 8), c(2, 8), c(3, 7), c(4, 5), c(5, 4), c(6, 3)])).toMatch(/7,7.*4.*diminuindo/);
    expect(watchTrend([c(1, 3), c(2, 3), c(3, 6), c(4, 7)])).toMatch(/não apagam/);
  });
});
