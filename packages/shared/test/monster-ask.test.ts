import { describe, expect, it } from "vitest";
import { monstersToAsk, type MonsterAskCtx, type ThoughtRecord } from "../src";

const NOW = Date.UTC(2026, 11, 11, 15);
const rec = (monsterId: string, daysAgo: number): ThoughtRecord => ({ id: `${monsterId}-${daysAgo}`, ts: NOW - daysAgo * 864e5, monsterId, thought: "", response: "r", kind: "visao" });
const ids = (ctx: MonsterAskCtx, t: ThoughtRecord[] = []) => monstersToAsk(ctx, t, NOW).map(m => m.id);

describe("pergunta sobre monstros ao concluir", () => {
  it("cada conclusão sugere 3 monstros que existem", () => {
    for (const c of ["social", "casa", "experimento", "pausa", "chefe"] as MonsterAskCtx[]) {
      const l = monstersToAsk(c, [], NOW);
      expect(l).toHaveLength(3);
      expect(l.every(Boolean)).toBe(true);
    }
  });
  it("missão social pergunta pelos padrões de ansiedade social", () => {
    expect(ids("social")).toEqual(["holofote", "leitor", "vidente"]);
  });
  it("um monstro que a pessoa nomeou há pouco entra no lugar do último", () => {
    expect(ids("social", [rec("apagador", 2), rec("peneira", 5)])).toEqual(["holofote", "leitor", "apagador"]);
  });
  it("não repete um monstro que já está na lista", () => {
    expect(ids("social", [rec("leitor", 1)])).toEqual(["holofote", "leitor", "vidente"]);
  });
  it("registros antigos (mais de 30 dias) não mudam a lista", () => {
    expect(ids("pausa", [rec("apagador", 40)])).toEqual(["remoedor", "critico", "termometro"]);
  });
});
