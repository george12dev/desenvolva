import { describe, expect, it } from "vitest";
import { KIT_MOMENTS, KIT_NOW, KIT_SITUATIONS, orderKitNow, RUMINATION_STEPS, RUMINATION_SWITCH, RUMINATION_TOPICS, SKILLS, VIGIA_STEPS } from "../src";

describe("Kit de bolso", () => {
  it("cada técnica aparece em exatamente um momento", () => {
    const ids = KIT_MOMENTS.flatMap(m => m.skills);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(SKILLS.map(s => s.id).sort());
  });
});

describe("Kit de bolso: situações e exemplos", () => {
  const ids = new Set(SKILLS.map(s => s.id));
  it("tem 14 situações (show, academia e lugar cheio entraram), cada uma com 3 passos, frases e técnicas que existem", () => {
    expect(KIT_SITUATIONS).toHaveLength(14);
    expect(new Set(KIT_SITUATIONS.map(s => s.id)).size).toBe(14);
    for (const s of KIT_SITUATIONS) {
      expect(s.steps).toHaveLength(3);
      expect(s.phrases.length).toBeGreaterThanOrEqual(2);
      expect(s.skills.length).toBeGreaterThan(0);
      for (const k of s.skills) expect(ids.has(k), `${s.id}: ${k}`).toBe(true);
    }
  });
  it("cada técnica tem 3 exemplos, o primeiro é o exemplo curto", () => {
    for (const s of SKILLS) {
      expect(s.examples).toHaveLength(3);
      expect(s.examples[0]).toBe(s.example);
    }
  });
});

describe("Kit de bolso: caminho Estou remoendo", () => {
  it("tem 3 passos e 4 assuntos completos", () => {
    expect(RUMINATION_STEPS).toHaveLength(3);
    expect(RUMINATION_TOPICS.map(t => t.id)).toEqual(["passado", "futuro", "pessoa", "varios"]);
    for (const t of RUMINATION_TOPICS) {
      expect(t.fact && t.story && t.selfTalk).toBeTruthy();
      expect(t.others).toHaveLength(3);
    }
  });
  it("é genérico: serve para qualquer assunto, não só relacionamentos", () => {
    const all = RUMINATION_TOPICS.map(t => `${t.title} ${t.hint}`).join(" ");
    for (const w of ["Trabalho", "saúde", "Família", "erro", "Não sei"]) expect(all).toContain(w);
    expect(all).not.toMatch(/humor|namorad/i);
  });
  it("tem 5 ideias para mudar de atividade e o replay não está mais nas situações", () => {
    expect(RUMINATION_SWITCH).toHaveLength(5);
    expect(KIT_SITUATIONS.some(s => s.id === "replay")).toBe(false);
  });
});

describe("Kit: O que está acontecendo agora?", () => {
  it("tem no máximo 5 respostas, cada uma com situação e técnica que existem, ou um caminho", () => {
    expect(KIT_NOW.length).toBeLessThanOrEqual(5);
    expect(new Set(KIT_NOW.map(k => k.id)).size).toBe(KIT_NOW.length);
    for (const k of KIT_NOW) {
      if (k.path) { expect(k.situation).toBeUndefined(); continue; }
      const si = KIT_SITUATIONS.find(s => s.id === k.situation);
      expect(si, k.id).toBeTruthy();
      expect(k.doNow, k.id).toBeTruthy();
      expect(si!.skills, k.id).toContain(k.skill);
      expect(SKILLS.some(s => s.id === k.skill)).toBe(true);
    }
    expect(KIT_NOW.some(k => k.path === "rumination")).toBe(true);
  });
  it("se vigiar e achar que estão olhando abrem o guia de 1 minuto", () => {
    const k = KIT_NOW.find(x => x.id === "olhando")!;
    expect(k.path).toBe("vigia");
    expect(k.title).toMatch(/vigiando/);
    expect(VIGIA_STEPS.length).toBeLessThanOrEqual(5);
    expect(VIGIA_STEPS.map(s => s.text).join(" ")).toMatch(/quantas pessoas/);
    expect(VIGIA_STEPS.map(s => s.text).join(" ").toLowerCase()).not.toMatch(/olhos? nos olhos|contato visual|encar/);
  });
  it("as mais tocadas sobem; empate mantém a ordem", () => {
    expect(orderKitNow({}).map(k => k.id)).toEqual(KIT_NOW.map(k => k.id));
    const o = orderKitNow({ remoendo: 3, olhando: 1 }).map(k => k.id);
    expect(o.slice(0, 2)).toEqual(["remoendo", "olhando"]);
    expect(o.slice(2)).toEqual(KIT_NOW.map(k => k.id).filter(id => id !== "remoendo" && id !== "olhando"));
  });
});
