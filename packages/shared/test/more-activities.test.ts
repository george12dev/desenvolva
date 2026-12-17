import { describe, expect, it } from "vitest";
import { SEED } from "../src/seed";
import { MORE_ACTIVITIES, MORE_ACTIVITY_SKILL } from "../src/seed-more";
import { SKILLS, skillOfStep } from "../src/rpg-skills";
import { contentSchemas } from "../src/schemas";

describe("tarefas a mais", () => {
  it("são 65 (60 + a17, spec dentro-fora-habito-cartao, + a18, spec escada-de-desafios, + a19, a20, e26, spec lugares-reais-e-participar, + a21, spec academia-sem-celular), com ids únicos e válidas para o admin", () => {
    expect(MORE_ACTIVITIES).toHaveLength(66);
    const ids = SEED.ACTIVITIES.map(a => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of MORE_ACTIVITIES) expect(contentSchemas.activity.safeParse(a).success, a.id).toBe(true);
  });
  it("cobrem os três degraus e os contextos novos", () => {
    for (const d of [1, 2, 3]) expect(MORE_ACTIVITIES.filter(a => a.diff === d).length).toBeGreaterThan(5);
    for (const ctx of ["trabalho", "online", "familia", "social", "casa"]) expect(MORE_ACTIVITIES.some(a => a.ctx === ctx), ctx).toBe(true);
    for (const a of MORE_ACTIVITIES) expect(SEED.CONTEXTS[a.ctx], a.id).toBeTruthy();
  });
  it("cada uma treina uma técnica do Kit que existe", () => {
    const kit = new Set(SKILLS.map(s => s.id));
    for (const a of MORE_ACTIVITIES) {
      expect(kit.has(MORE_ACTIVITY_SKILL[a.id]!), a.id).toBe(true);
      expect(skillOfStep("activity", a.id)?.id, a.id).toBe(MORE_ACTIVITY_SKILL[a.id]);
    }
  });
  it("nunca pedem contato visual nem exposição forçada", () => {
    const all = MORE_ACTIVITIES.map(a => [a.name, a.desc, a.goal, ...a.steps].join(" ").toLowerCase()).join(" ");
    expect(all).not.toMatch(/olhos? nos olhos|contato visual|encar(e|ar)|obrigatóri/);
  });
  it("os desafios dos lugares reais estão na escada e não pedem contato visual", () => {
    for (const id of ["a19", "a20", "e26"]) {
      const a = MORE_ACTIVITIES.find(x => x.id === id)!;
      expect(a.challenge, id).toBe(true);
      expect(a.diff, id).toBe(2);
    }
    expect(MORE_ACTIVITIES.find(x => x.id === "a20")!.ctx).toBe("academia");
  });
  it("o intervalo sem celular é o degrau leve da academia, abaixo de treinar sem se acompanhar", () => {
    const a = MORE_ACTIVITIES.find(x => x.id === "a21")!;
    expect(a.challenge).toBe(true);
    expect(a.module).toBe("A");
    expect(a.ctx).toBe("academia");
    expect(a.diff).toBe(1);
    expect(MORE_ACTIVITIES.find(x => x.id === "a20")!.diff).toBe(2);
    const text = [a.name, a.desc, a.goal, ...a.steps].join(" ").toLowerCase();
    expect(text).toMatch(/celular/);
    expect(text).not.toMatch(/postura|olhos? nos olhos|contato visual|precisa olhar/);
  });
});
