import { describe, expect, it } from "vitest";
import { KIT_MOMENTS, SKILLS } from "../src";

describe("Kit de bolso", () => {
  it("cada técnica aparece em exatamente um momento", () => {
    const ids = KIT_MOMENTS.flatMap(m => m.skills);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(SKILLS.map(s => s.id).sort());
  });
});
