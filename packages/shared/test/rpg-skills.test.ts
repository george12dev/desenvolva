import { describe, expect, it } from "vitest";
import { SKILLS, skillOfStep } from "../src/rpg-skills";
import { SEED } from "../src/seed";

describe("habilidades na rotina", () => {
  it("toda habilidade diz quando usar e tem um exemplo curto", () => {
    for (const s of SKILLS) {
      expect(s.when.length, s.id).toBeGreaterThan(10);
      expect(s.when.length, s.id).toBeLessThan(80);
      expect(s.example.length, s.id).toBeGreaterThan(10);
      expect(s.example.length, s.id).toBeLessThan(90);
    }
  });

  it("toda missão e toda pausa do catálogo apontam para uma habilidade", () => {
    for (const a of SEED.ACTIVITIES) expect(skillOfStep("activity", a.id), a.id).not.toBeNull();
    for (const p of SEED.MINDFULNESS) expect(skillOfStep("mind", p.id), p.id).not.toBeNull();
  });

  it("prefere a habilidade cuja prática principal é o passo", () => {
    expect(skillOfStep("activity", "a2")?.id).toBe("foco");
    expect(skillOfStep("quest", "e4")?.id).toBe("assunto");
    expect(skillOfStep("mind", "m1")?.id).toBe("ancora");
    expect(skillOfStep("experiment", "x")?.id).toBe("experimento");
    expect(skillOfStep("boss", "x")).toBeNull();
  });
});
