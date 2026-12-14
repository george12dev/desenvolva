import { describe, expect, it } from "vitest";
import { QUALITY_PROMPTS, QUALITY_WORDS, SEED, qualityAnsweredToday, qualityMemory, qualityOfDay, qualityReminder } from "../src";

const D = 864e5, NOW = Date.UTC(2026, 11, 14, 15), TZ = "America/Sao_Paulo";
const st = (inventory: { id: string; ts: number; category: string; text: string }[]) => ({ inventory, profile: { timezone: TZ } }) as never;

describe("uma qualidade sua", () => {
  it("mesma pergunta o dia todo, outra no dia seguinte, as 7 aparecem", () => {
    expect(qualityOfDay(NOW - 3 * 3600e3, TZ)).toBe(qualityOfDay(NOW + 5 * 3600e3, TZ));
    expect(qualityOfDay(NOW + D, TZ)).not.toBe(qualityOfDay(NOW, TZ));
    const seen = new Set(Array.from({ length: 7 }, (_, i) => qualityOfDay(NOW + i * D, TZ).q));
    expect(seen.size).toBe(QUALITY_PROMPTS.length);
  });
  it("cada pergunta cai numa categoria que existe no Inventário de Valor", () => {
    const cats = new Set(SEED.INVENTORY_CATS.map(c => c.id));
    for (const p of QUALITY_PROMPTS) expect(cats.has(p.cat)).toBe(true);
  });
  it("respondida = algo novo no Inventário hoje; amanhã volta", () => {
    expect(qualityAnsweredToday(st([]), NOW)).toBe(false);
    expect(qualityAnsweredToday(st([{ id: "a", ts: NOW - D, category: "qualidades", text: "x" }]), NOW)).toBe(false);
    expect(qualityAnsweredToday(st([{ id: "a", ts: NOW - 3600e3, category: "valores", text: "x" }]), NOW)).toBe(true);
    expect(qualityAnsweredToday(st([{ id: "a", ts: NOW, category: "valores", text: "x" }]), NOW + D)).toBe(false);
  });
  it("lembra uma frase antiga, nunca a de hoje", () => {
    expect(qualityMemory(st([{ id: "h", ts: NOW, category: "qualidades", text: "hoje" }]), NOW)).toBeNull();
    expect(qualityMemory(st([{ id: "h", ts: NOW, category: "qualidades", text: "hoje" }, { id: "o", ts: NOW - 5 * D, category: "qualidades", text: "antiga" }]), NOW)).toBe("antiga");
  });
  it("textos gentis: sem cobrança, sem elogio vazio", () => {
    const all = [...QUALITY_PROMPTS.flatMap(p => [p.q, p.hint, qualityReminder(p).body]), ...QUALITY_WORDS].join(" ");
    expect(all).not.toMatch(/precisa|deve|esqueceu|ontem|incrível|perfeit|!/i);
    expect(QUALITY_WORDS.join(" ")).not.toMatch(/bonit|beleza|popular/i);
  });
});
