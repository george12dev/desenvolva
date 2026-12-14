import { describe, expect, it } from "vitest";
import { pastProof, sameSituation, triedSituations } from "../src/proofs";
import type { Experiment } from "../src/types";

const exp = (o: Partial<Experiment>): Experiment => ({
  id: "e", ts: 1, status: "concluido", situation: "Fila do mercado", prediction: "Vão reparar que estou nervoso", beliefBefore: null, useBelief: false,
  safety: [], tryBehavior: "", plan: "", diff: 1, doneTs: 10, facts: "", interp: "", happened: "nao",
  beliefAfter: null, learning: "Ninguém reparou.", safetyDropped: true, planDay: null, ...o
});

describe("lembrar das provas (docs/specs/lembrar-das-provas.md)", () => {
  it("reconhece a mesma situação sem ligar para acentos, maiúsculas ou espaços, e quando uma contém a outra", () => {
    expect(sameSituation("Fila do mercado", "  fila do MERCADO ")).toBe(true);
    expect(sameSituation("Academia", "acadêmia")).toBe(true);
    expect(sameSituation("Fila do mercado", "fila do mercado perto de casa")).toBe(true);
    expect(sameSituation("Fila do mercado", "Academia")).toBe(false);
    expect(sameSituation("", "Academia")).toBe(false);
    expect(sameSituation("a", "academia")).toBe(false); // curto demais para contar como a mesma
  });

  it("mostra o último concluído da mesma situação e conta quantas vezes aconteceu por inteiro", () => {
    const list = [
      exp({ id: "1", doneTs: 10, happened: "nao" }),
      exp({ id: "2", doneTs: 30, happened: "sim", prediction: "Vou travar" }),
      exp({ id: "3", doneTs: 20, happened: "parcial" }),
      exp({ id: "4", doneTs: 40, situation: "Academia" }),
      exp({ id: "5", status: "planejado", doneTs: null, happened: "" }),
      exp({ id: "6", doneTs: 50, happened: "" })
    ];
    const p = pastProof(list, "fila do mercado")!;
    expect(p.last.id).toBe("2");
    expect(p).toMatchObject({ n: 3, full: 1 });
  });

  it("sem experimento concluído na mesma situação, não mostra nada", () => {
    expect(pastProof([exp({ situation: "Academia" })], "Fila do mercado")).toBeNull();
    expect(pastProof([exp({ status: "planejado", happened: "" })], "Fila do mercado")).toBeNull();
    expect(pastProof([exp({})], "")).toBeNull();
  });

  it("as situações já testadas vêm das mais recentes, sem repetir", () => {
    const list = [exp({ doneTs: 10, situation: "Academia" }), exp({ doneTs: 30, situation: "Fila do mercado" }), exp({ doneTs: 20, situation: "academia" }), exp({ doneTs: 40, situation: "Ônibus", status: "planejado" })];
    expect(triedSituations(list, 2)).toEqual(["Fila do mercado", "academia"]);
  });
});
