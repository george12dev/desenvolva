import { describe, expect, it } from "vitest";
import { buildContent, buildDiary, diaryText, NEW_CHARACTER } from "../src";
import type { UserState } from "../src";

const content = buildContent(null);
const NOW = Date.UTC(2026, 11, 12, 15);
const D = 864e5;
const base = (): UserState => ({
  profile: { id: "u", name: "Ana", priorities: [], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [{ id: "x", ts: NOW - D, amount: 40, type: "experimento", label: "XP", src: "exp", ref: "e1", skills: [] }],
  completions: [{ id: "c", ts: NOW - 2 * D, activityId: "a1", note: "Vi um ipê florido.", safety: false, repeat: false }, { id: "c2", ts: NOW - D, activityId: "a6", note: "", safety: false, repeat: false }],
  quests: [],
  experiments: [{ id: "e1", ts: NOW - 5 * D, status: "concluido", situation: "Perguntar na reunião", prediction: "Vão rir", beliefBefore: 80, useBelief: true, safety: ["Ensaiar"], tryBehavior: "Perguntar sem ensaiar", plan: "", diff: 2, doneTs: NOW - 4 * D, facts: "Responderam normal", interp: "", happened: "nao", beliefAfter: 30, learning: "Ninguém riu", safetyDropped: true }],
  mindfulness: [], journal: [{ id: "j", ts: NOW - 40 * D, kind: "diario", prompt: "", text: "Dia antigo", selfEsteem: 6, confidence: null }],
  inventory: [{ id: "i", ts: NOW - 3 * D, category: "qualidades", text: "Sou leal" }],
  reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, checkins: [{ id: "k", ts: NOW - 2 * D, score: 6 }],
  rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [{ id: "t", ts: NOW - D, monsterId: "holofote", thought: "Todos estão me olhando", response: "Cada um estava no celular", kind: "visao" }], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});

describe("baixar meu diário", () => {
  it("junta pensamentos, experimentos, aprendizados e valor do período, em ordem", () => {
    const d = buildDiary(base(), content, "30", NOW);
    expect(d.sections.map(s => s.id)).toEqual(["quinzena", "pensamentos", "experimentos", "aprendizados", "valor"]);
    expect(d.sections[0]!.entries[0]!.title).toBe("6 de 10");
    const exp = d.sections[2]!.entries[0]!;
    expect(exp.lines).toContainEqual(["A previsão aconteceu?", "Não aconteceu"]);
    expect(exp.lines).toContainEqual(["Quanto acreditava antes", "80%"]);
    expect(d.sections[3]!.entries).toHaveLength(1); // tarefa sem nota fica de fora
    expect(d.who).toBe("Ana");
  });
  it("'Tudo' inclui o diário antigo; nunca mostra XP", () => {
    const d = buildDiary(base(), content, "tudo", NOW);
    expect(d.sections.some(s => s.id === "diario")).toBe(true);
    const txt = diaryText(d);
    expect(txt).toContain("Dia antigo");
    expect(txt).not.toMatch(/\bXP\b|nível/i);
  });
  it("sem registros, não tem seções", () => {
    const s = base(); s.completions = []; s.experiments = []; s.journal = []; s.inventory = []; s.rpg.thoughts = []; s.checkins = [];
    expect(buildDiary(s, content, "tudo", NOW).sections).toEqual([]);
  });
});
