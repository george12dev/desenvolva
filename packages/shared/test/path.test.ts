import { describe, expect, it } from "vitest";
import { appPath, NEW_CHARACTER } from "../src";
import type { UserState } from "../src";

const base = (): UserState => ({
  profile: { id: "u", name: "", priorities: [], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});
const PRESSURE = /atras|perdeu|deveria|obrigat|sequ[êe]ncia|streak|\bxp\b/i;

describe("seu caminho no app", () => {
  it("começa pela missão e se marca sozinho, mesmo fora de ordem", () => {
    const s = base();
    expect(appPath(s)).toMatchObject({ next: 0, doneN: 0 });
    expect(appPath(s).steps[0].id).toBe("missao");
    s.reads["l1"] = 1; // fez o 3º antes
    expect(appPath(s)).toMatchObject({ next: 0, doneN: 1 });
    s.completions.push({ id: "c", ts: 1, activityId: "a1", note: "", safety: false, repeat: false });
    s.mindfulness.push({ id: "m", ts: 1, practiceId: "p", plannedSecs: 60, secs: 60, note: "" });
    expect(appPath(s).steps[appPath(s).next].id).toBe("trilha"); // trilhas à vista (docs/specs/trilhas-a-vista.md)
    s.trails = { "trilha:puxar-conversa": { startedTs: 1, activeTs: 1, pausedTs: null, doneTs: null } };
    expect(appPath(s).steps[appPath(s).next].id).toBe("estima");
  });

  it("com o RPG discreto, os passos do RPG saem", () => {
    const s = base();
    const all = appPath(s).steps.length;
    s.profile.rpgHidden = true;
    const ids = appPath(s).steps.map(x => x.id);
    expect(ids.length).toBeLessThan(all);
    expect(ids).not.toContain("habilidade");
    expect(ids).toContain("experimento");
  });

  it("os textos não cobram", () => {
    for (const st of appPath(base()).steps) expect(`${st.title} ${st.text}`).not.toMatch(PRESSURE);
  });
});
