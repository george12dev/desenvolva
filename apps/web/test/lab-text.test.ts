import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* docs/specs/perguntas-simples-experimento.md: textos do Laboratório sem "previsão", "prevê" ou "crença". */
describe("textos do Laboratório", () => {
  it("não usam palavras técnicas", () => {
    const src = readFileSync(new URL("../src/components/lab.tsx", import.meta.url), "utf8");
    const texts = [...src.matchAll(/"([^"]*[A-Za-zÀ-ú][^"]*)"|>([^<>{}]+)</g)].map(m => m[1] ?? m[2]).join("\n");
    expect(texts).not.toMatch(/previs|prevê|previu|crença|comportamentos? de segurança/i);
    expect(src).toContain("Sem esse hábito, o que você acha que vai acontecer?");
  });
});
