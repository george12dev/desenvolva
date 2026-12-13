import { describe, expect, it } from "vitest";
import { monstersToAsk, suggestMonsters, type MonsterAskCtx, type ThoughtRecord } from "../src";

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

describe("sugerir monstro pelo texto (registro livre)", () => {
  it("sugere pelo que a pessoa escreveu, sem acento nem maiúscula", () => {
    expect(suggestMonsters("Todo mundo está OLHANDO pra mim")[0]?.id).toBe("holofote");
    expect(suggestMonsters("E se eu for demitido? Vai dar errado.")[0]?.id).toBe("vidente");
    expect(suggestMonsters("Eu deveria ter respondido melhor").map(m => m.id)).toContain("deveria");
    expect(suggestMonsters("Ela está brava comigo").map(m => m.id)).toContain("leitor");
  });
  it("não sugere nada quando nada encaixa, e no máximo 3", () => {
    expect(suggestMonsters("comprei pão")).toEqual([]);
    expect(suggestMonsters("")).toEqual([]);
    expect(suggestMonsters("e se der errado, sou um idiota, deveria ser perfeito, foi sorte, minha culpa").length).toBe(3);
  });
  it("palavra inteira: “e se” não pega “e sempre”", () => {
    expect(suggestMonsters("e sempre foi assim").map(m => m.id)).not.toContain("vidente");
  });
});
