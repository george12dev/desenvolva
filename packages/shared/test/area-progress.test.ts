import { describe, expect, it } from "vitest";
import { activityStyle, APP_AREAS, appAreaOf, AREAS, areaActivity, areaProgress, areaToTrain, buildContent, DAY, FOCUS_AREAS, NEW_CHARACTER } from "../src";
import type { PriorityId, UserState } from "../src";

const content = buildContent(null);
const NOW = Date.UTC(2026, 11, 13, 15);
const base = (priorities: PriorityId[] = [], difficulty = 2): UserState => ({
  profile: { id: "u", name: "", priorities, frequency: 4, difficulty, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});
let n = 0;
/** Faz uma tarefa: registra a conclusão e o XP com as habilidades dela. */
function done(s: UserState, id: string, ts: number) {
  const a = content.activities.find(x => x.id === id)!;
  s.completions.push({ id: `c${n}`, ts, activityId: id, note: "", safety: false, repeat: false });
  s.xp.push({ id: `x${n++}`, ts, amount: 20, type: a.type, label: a.name, src: "act", ref: id, skills: a.skills });
}
const first = (module: string) => content.activities.find(a => a.module === module && a.period === "diaria" && a.diff === 1)!.id;

describe("o que treinar agora", () => {
  it("lista única de 7: cobre todo estilo, toda opção de destaque e toda tarefa diária", () => {
    expect(APP_AREAS).toHaveLength(7);
    for (const a of AREAS) expect(appAreaOf(a.id), a.id).toBeTruthy();
    const prios = APP_AREAS.flatMap(a => a.priorities);
    for (const p of [...content.skills.map(k => k.id), ...FOCUS_AREAS.map(f => f.id)]) expect(prios.filter(x => x === p), p).toHaveLength(1);
    for (const a of content.activities) expect(appAreaOf(activityStyle(a.id, a.module)), a.id).toBeTruthy();
  });
  it("7 áreas, as escolhidas primeiro", () => {
    const rows = areaProgress(base(["corpo", "coragem"]), content, NOW);
    expect(rows).toHaveLength(7);
    expect(rows.slice(0, 2).map(r => r.id).sort()).toEqual(["conversa", "corpo"]);
    expect(rows.every((r, i) => r.chosen === i < 2)).toBe(true);
  });
  it("sugere a escolhida que menos apareceu em 2 semanas, com uma tarefa dela", () => {
    const s = base(["comunica", "corpo"]);
    for (let i = 0; i < 5; i++) done(s, first("H"), NOW - 30 * DAY - i * DAY); // corpo: muito, mas antigo
    done(s, first("G"), NOW - 2 * DAY); // comunicação: pouco, mas recente
    const p = areaToTrain(s, content, NOW)!;
    expect(p.area.id).toBe("corpo");
    expect(p.activity?.module).toBe("H");
    expect(p.reason).toMatch(/últimas 2 semanas/);
    expect(p.reason).not.toMatch(/atras|falhou|deveria|XP/i);
  });
  it("empate em 2 semanas vai para a de menor total", () => {
    const s = base(["comunica", "corpo"]);
    done(s, first("G"), NOW - 40 * DAY);
    expect(areaToTrain(s, content, NOW)!.area.id).toBe("corpo");
  });
  it("sem escolhidas, usa todas", () => {
    expect(areaToTrain(base(), content, NOW)).not.toBeNull();
  });
  it("o total só soma", () => {
    const s = base(["corpo"]);
    done(s, first("H"), NOW - 20 * DAY);
    const before = areaProgress(s, content, NOW).find(r => r.id === "corpo")!.total;
    done(s, first("H"), NOW - DAY);
    const later = areaProgress(s, content, NOW + 60 * DAY).find(r => r.id === "corpo")!.total;
    expect(later).toBe(before + 1);
  });
  it("tarefa dentro da dificuldade escolhida e sem repetir a de ontem", () => {
    for (const id of ["conversa", "estima", "atencao", "valores", "corpo", "pensamentos"] as const) {
      const a = areaActivity(base([], 1), content, id, NOW);
      expect(a, id).not.toBeNull();
      expect(a!.diff, id).toBe(1);
    }
    const s = base(["corpo"]);
    const a = areaActivity(s, content, "corpo", NOW)!;
    done(s, a.id, NOW - DAY / 2);
    expect(areaActivity(s, content, "corpo", NOW)!.id).not.toBe(a.id);
  });
});
