import { describe, expect, it } from "vitest";
import { SEED, VOICE_LINES, pauseAfter, rankVoices, spokenCue, splitSentences, voiceScore } from "../src";

const v = (name: string, lang = "pt-BR", localService = true) => ({ name, lang, localService });

describe("voz guiada: escolha da voz", () => {
  it("prefere vozes neurais e deixa as robóticas por último", () => {
    const list = [v("Eddy (Português (Brasil))"), v("Microsoft Maria - Portuguese (Brazil)"), v("Luciana"),
      v("Google português do Brasil", "pt-BR", false), v("Microsoft Francisca Online (Natural) - Portuguese (Brazil)", "pt-BR", false),
      v("Joana", "pt-PT"), v("Samantha", "en-US"), v("Luciana (Melhorada)")];
    expect(rankVoices(list).map(x => x.name)).toEqual([
      "Microsoft Francisca Online (Natural) - Portuguese (Brazil)", "Google português do Brasil", "Luciana (Melhorada)",
      "Luciana", "Microsoft Maria - Portuguese (Brazil)", "Joana", "Eddy (Português (Brasil))",
    ]);
  });
  it("aceita pt_BR com sublinhado (Android) e reconhece as vozes naturais do Google", () => {
    expect(voiceScore(v("Google português do Brasil 1 (Natural)", "pt_BR"))).toBeGreaterThan(voiceScore(v("Google português do Brasil")));
  });
  it("ignora vozes de outras línguas", () => {
    expect(rankVoices([v("Samantha", "en-US")])).toEqual([]);
  });
});

describe("voz guiada: o que é falado", () => {
  it("toda instrução de mindfulness do conteúdo inicial tem versão falada", () => {
    for (const p of SEED.MINDFULNESS) for (const c of p.cues) {
      const s = spokenCue(c);
      expect(s, c).not.toEqual(splitSentences(c));
      expect(s.every(x => x.length <= 90), c).toBe(true);
    }
  });
  it("instrução editada no admin cai para o texto da tela, frase por frase", () => {
    expect(spokenCue("Respire fundo. Solte devagar.")).toEqual(["Respire fundo.", "Solte devagar."]);
  });
  it("pausa maior em reticências e fim de frase do que em vírgula", () => {
    expect(pauseAfter("o ar entrando…")).toBeGreaterThan(pauseAfter("Fique com ele."));
    expect(pauseAfter("Fique com ele.")).toBeGreaterThan(pauseAfter("subindo,"));
    expect(VOICE_LINES.intro("Sons ao redor")[0]).toContain("Sons ao redor");
  });
});
