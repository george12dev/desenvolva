import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { SEED, VOICE_CLIPS, VOICE_LINES, clipKey, pauseAfter, practicePhrases, rankVoices, spokenCue, splitSentences, voicePhrases, voiceScore } from "../src";

const PUBLIC = join(__dirname, "../../../apps/web/public");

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

describe("voz guiada: áudios gravados", () => {
  it("toda frase das práticas do conteúdo inicial tem áudio gravado (rode pnpm voice:generate se falhar)", () => {
    const have = new Set(VOICE_CLIPS.keys);
    for (const p of SEED.MINDFULNESS) for (const s of practicePhrases(p)) expect(have.has(clipKey(s)), s).toBe(true);
  });
  it("cada frase gravada tem um nome único e o arquivo existe", () => {
    const phrases = voicePhrases(SEED.MINDFULNESS);
    expect(new Set(phrases.map(clipKey)).size).toBe(phrases.length);
    expect(VOICE_CLIPS.keys.length).toBe(phrases.length);
    for (const k of VOICE_CLIPS.keys) expect(existsSync(join(PUBLIC, VOICE_CLIPS.dir, `${k}.mp3`)), k).toBe(true);
  });
  it("o nome do arquivo ignora espaços sobrando", () => {
    expect(clipKey("  Respire  com calma. ")).toBe(clipKey("Respire com calma."));
    expect(clipKey("Respire com calma.")).not.toBe(clipKey("Respire com calma!"));
  });
});
