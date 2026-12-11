import { describe, expect, it } from "vitest";
import { buildContent, dayPlan, MENTORS, NEW_CHARACTER, DAY } from "../src";
import type { UserState } from "../src";

const content = buildContent(null);
const NOW = Date.UTC(2026, 11, 10, 15);
const base = (): UserState => ({
  profile: { id: "u", name: "", priorities: ["atencao"], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});

describe("seu dia (checklist)", () => {
  it("tem uma missão, uma pausa e a ideia do dia, nada feito no começo", () => {
    const p = dayPlan(base(), content, NOW);
    expect(p.map(x => x.kind)).toEqual(["mission", "mind", "idea"]);
    expect(p.every(x => !x.done)).toBe(true);
    expect(p[0].step?.reason.length).toBeGreaterThan(10);
  });

  it("não muda enquanto você marca os itens, e marca sozinho o que foi feito hoje", () => {
    const s = base();
    const before = dayPlan(s, content, NOW);
    const m = before[0];
    if (m.step!.kind === "mind") s.mindfulness.push({ id: "z", ts: NOW - 1000, practiceId: m.id, plannedSecs: 300, secs: 300, note: "" });
    else s.completions.push({ id: "z", ts: NOW - 1000, activityId: m.id, note: "", safety: false, repeat: false });
    s.mindfulness.push({ id: "y", ts: NOW - 500, practiceId: "qualquer", plannedSecs: 60, secs: 60, note: "" });
    s.reads[before[2].id] = NOW - 100;
    const after = dayPlan(s, content, NOW);
    expect(after.map(x => x.id)).toEqual(before.map(x => x.id));
    expect(after.map(x => x.done)).toEqual([true, true, true]);
  });

  it("o que foi feito ontem não marca hoje", () => {
    const s = base();
    const id = dayPlan(s, content, NOW)[2].id;
    s.reads[id] = NOW - DAY;
    expect(dayPlan(s, content, NOW)[2].done).toBe(false);
  });

  it("aceitar missão de NPC, ler, anotar ou registrar pensamento hoje não troca a missão do dia", () => {
    const before = dayPlan(base(), content, NOW).map(x => x.id);
    for (const m of MENTORS) {
      const s = base();
      s.rpg.quests[m.id] = { startedTs: NOW - 1000, doneTs: null };
      expect(dayPlan(s, content, NOW).map(x => x.id)).toEqual(before);
    }
    const s = base();
    for (const x of content.stoic) s.reads[x.id] = NOW - 100;
    for (const x of content.lessons) s.reads[x.id] = NOW - 100;
    s.rpg.thoughts.push({ id: "t", ts: NOW - 50, monsterId: "remoedor", thought: "", response: "x", kind: "acao" });
    s.journal.push({ id: "j", ts: NOW - 40 } as never);
    s.inventory.push({ id: "i", ts: NOW - 30 } as never);
    expect(dayPlan(s, content, NOW).map(x => x.id)).toEqual(before);
  });

  it("a hora do dia não troca a missão", () => {
    const morning = Date.UTC(2026, 11, 10, 10); // 7h em São Paulo
    const night = Date.UTC(2026, 11, 11, 2); // 23h em São Paulo, mesmo dia
    const s = base();
    s.completions.push({ id: "z", ts: Date.UTC(2026, 11, 3, 12), activityId: "a1", note: "", safety: false, repeat: false });
    expect(dayPlan(s, content, night).map(x => x.id)).toEqual(dayPlan(s, content, morning).map(x => x.id));
  });
});

