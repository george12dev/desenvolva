import { describe, expect, it } from "vitest";
import { buildContent, counts, earnedAchievements, fromLegacy, levelInfo, recommend, skillPoints, xpTotal, isReturn, DAY, seedItems, NEW_CHARACTER, bagDrops, bagScrolls, DROPS, MONSTERS, MENTORS, ITEM_BY_ID, CLASSES, mentorsFor } from "../src";
import type { UserState } from "../src";

const content = buildContent(null);
const base = (): UserState => ({
  profile: { id: "u", name: "", priorities: ["atencao"], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});

describe("regras", () => {
  it("começa como Observador com 0 XP", () => {
    const s = base();
    expect(xpTotal(s)).toBe(0);
    expect(levelInfo(s, content.levels).n).toBe(1);
  });
  it("não sobe de nível só com XP, exige experiências", () => {
    const s = base();
    s.xp.push({ id: "1", ts: 1, amount: 500, type: "pratica", label: "x", src: "act", ref: "a1", skills: ["atencao"] });
    expect(levelInfo(s, content.levels).n).toBe(1);
    s.completions.push({ id: "c", ts: 1, activityId: "a1", note: "aprendi", safety: false, repeat: false });
    expect(levelInfo(s, content.levels).n).toBe(2);
  });
  it("nível nunca regride", () => {
    const s = base(); s.profile.maxLevel = 3;
    expect(levelInfo(s, content.levels).n).toBe(3);
  });
  it("pontos de atributo vêm só das transações", () => {
    const s = base();
    s.xp.push({ id: "1", ts: 1, amount: 20, type: "mindfulness", label: "x", src: "mind", ref: "m1", skills: ["mindful", "autonomia"] });
    expect(skillPoints(s).mindful).toBe(15);
    expect(counts(s).areas).toBe(2);
  });
  it("conquista Recomeço detecta pausa de 7 dias", () => {
    const s = base();
    s.xp.push({ id: "1", ts: 1000, amount: 1, type: "leitura", label: "", src: "read", ref: "l1", skills: [] });
    expect(isReturn(s, 8 * DAY)).toBe(true);
    expect(isReturn(s, 2 * DAY)).toBe(false);
  });
  it("conquistas por experiências", () => {
    const s = base();
    s.completions.push({ id: "c", ts: 1, activityId: "e7", note: "", safety: false, repeat: false });
    expect(earnedAchievements(s, content)).toEqual(expect.arrayContaining(["first", "brave"]));
  });
  it("recomendações respeitam o período e não repetem missões em andamento", () => {
    const s = base(); s.quests.push({ activityId: "a1", status: "active", ts: 1 });
    const r = recommend(s, content, "diaria", 3);
    expect(r).toHaveLength(3);
    expect(r.every(a => a.period === "diaria" && a.id !== "a1")).toBe(true);
  });
  it("seed cobre todos os tipos editáveis", () => {
    const types = new Set(seedItems().map(r => r.type));
    expect([...types].sort()).toEqual(["activity", "book", "lesson", "practice", "reflection", "safety", "stoic"]);
  });
});

describe("importação do v1", () => {
  it("ignora dados de demonstração", () => {
    const p = fromLegacy({ v: 1, prefs: { name: "G" }, xp: [{ id: "a", ts: 1, amt: 20, type: "mindfulness", label: "x", src: "mind", ref: "m1", skills: [], demo: true }, { id: "b", ts: 2, amt: 15, type: "leitura", label: "y", src: "read", ref: "l1", skills: [] }], done: [], exps: [], mind: [], journal: [], inv: [], rlog: [], notes: [], reads: {}, books: [{ id: "b1", title: "T", author: "A", unit: "páginas", total: 10, cur: 3 }], quests: [] });
    expect(p.xp).toHaveLength(1);
    expect(p.xp[0].amount).toBe(15);
    expect(p.books[0]).toMatchObject({ id: "legacy-b1", catalogId: "b1", current: 3 });
  });
});

describe("mochila", () => {
  it("lembranças caem sempre de registros reais, na mesma quantidade", () => {
    const s = base();
    expect(bagDrops(s)).toHaveLength(0);
    s.mindfulness.push({ id: "m", ts: 1, practiceId: "m1", plannedSecs: 60, secs: 60, note: "" }, { id: "m2", ts: 2, practiceId: "m1", plannedSecs: 60, secs: 60, note: "" });
    s.rpg.thoughts.push({ id: "t", ts: 3, monsterId: "remoedor", thought: "", response: "Fui dormir", kind: "acao" });
    const bag = bagDrops(s);
    expect(bag.find(b => b.drop.id === "folha")?.qty).toBe(2);
    expect(bag.find(b => b.drop.id === "m-remoedor")?.records[0].text).toBe("Fui dormir");
  });
  it("todo monstro tem lembrança e os ids não se repetem", () => {
    expect(DROPS.filter(d => d.monsterId)).toHaveLength(MONSTERS.length);
    expect(new Set(DROPS.map(d => d.id)).size).toBe(DROPS.length);
  });
  it("usáveis são as habilidades desbloqueadas", () => {
    expect(bagScrolls({})).toHaveLength(0);
    expect(bagScrolls({ cronista: 1 }).map(s => s.id)).toEqual(["cronista"]);
  });
});

describe("mundo", () => {
  it("toda primeira classe tem um mestre, e toda segunda classe vê o mestre da primeira", () => {
    for (const c of CLASSES.filter(c => c.tier > 0)) expect(mentorsFor(c).master?.classId).toBe(c.tier === 1 ? c.id : c.parent);
    expect(mentorsFor(CLASSES[0]).master).toBeNull();
  });
  it("todo mentor entrega um item que existe", () => {
    for (const m of MENTORS) expect(ITEM_BY_ID[m.reward]?.source).toEqual({ k: "quest", mentor: m.id });
  });
});
