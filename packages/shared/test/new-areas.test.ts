import { describe, expect, it } from "vitest";
import { activityStyle, buildContent, prefsInput, recommend, dayPlan, DAY, NEW_AREAS, NEW_CHARACTER, newAreaInvite, newAreasToMeet, rankNextSteps, SEED, SKILLS, skillOfStep, contentSchemas } from "../src";
import { AREA_ACTIVITIES, AREA_ACTIVITY_SKILL } from "../src/seed-areas";
import type { UserState } from "../src";

const content = buildContent(null);
const THU = Date.UTC(2026, 11, 10, 15); // quinta: sem convite
const WED = Date.UTC(2026, 11, 9, 15); // quarta: dia do convite
const base = (): UserState => ({
  profile: { id: "u", name: "", priorities: [], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});
/** Quem já usa: fez cada tarefa diária das áreas antigas no último mês. */
const veteran = (now: number): UserState => {
  const s = base();
  content.activities.filter(a => a.period === "diaria" && !"GHIJ".includes(a.module))
    .forEach((a, i) => s.completions.push({ id: `c${i}`, ts: now - (5 + (i % 20)) * DAY, activityId: a.id, note: "", safety: false, repeat: false }));
  for (let i = 0; i < 3; i++) s.experiments.push({ id: `x${i}`, ts: now - (6 + i) * DAY, status: "concluido", situation: "s", prediction: "", beliefBefore: null, useBelief: false, safety: [], tryBehavior: "", plan: "", diff: 1, doneTs: now - (6 + i) * DAY, facts: "", interp: "", happened: "", beliefAfter: null, learning: "", safetyDropped: false });
  return s;
};

describe("áreas novas: conteúdo", () => {
  it("7 tarefas por área, ids únicos e válidas para o admin", () => {
    for (const m of ["G", "H", "I", "J"]) expect(AREA_ACTIVITIES.filter(a => a.module === m)).toHaveLength(7);
    const ids = SEED.ACTIVITIES.map(a => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of AREA_ACTIVITIES) expect(contentSchemas.activity.safeParse(a).success, a.id).toBe(true);
    for (const a of AREA_ACTIVITIES) expect(SEED.CONTEXTS[a.ctx], a.id).toBeTruthy();
  });
  it("cada área tem tarefas diárias (entram no rodízio) e a área vem do módulo", () => {
    for (const m of ["G", "H", "I", "J"]) expect(AREA_ACTIVITIES.filter(a => a.module === m && a.period === "diaria").length).toBeGreaterThanOrEqual(5);
    for (const a of AREA_ACTIVITIES) expect(NEW_AREAS).toContain(activityStyle(a.id, a.module));
  });
  it("cada tarefa treina uma técnica do Kit que existe", () => {
    const kit = new Set(SKILLS.map(s => s.id));
    for (const a of AREA_ACTIVITIES) {
      expect(kit.has(AREA_ACTIVITY_SKILL[a.id]!), a.id).toBe(true);
      expect(skillOfStep("activity", a.id)?.id, a.id).toBe(AREA_ACTIVITY_SKILL[a.id]);
    }
  });
  it("sem exposição forçada, sem promessa clínica e sem conselho médico", () => {
    const all = AREA_ACTIVITIES.map(a => [a.name, a.desc, a.goal, ...a.steps].join(" ").toLowerCase()).join(" ");
    expect(all).not.toMatch(/olhos? nos olhos|contato visual|encar(e|ar)|obrigatóri/);
    expect(all).not.toMatch(/cura|curar|trat(amento|ar a)|diagn|rem[ée]dio|medica|terapia|garant/);
  });
});

describe("áreas novas: rodízio da Meta de hoje", () => {
  it("quem já usa não é inundado: fora do dia de convite, nenhuma área nova puxa a missão", () => {
    const s = veteran(THU);
    expect(newAreaInvite(s, content, THU)).toBeNull();
    const list = rankNextSteps(s, content, THU);
    expect(NEW_AREAS).not.toContain(list[0]!.style);
    expect(list.some(x => x.why === "newArea")).toBe(false);
    expect(list.some(x => x.why === "style" && NEW_AREAS.includes(x.style!))).toBe(false);
  });

  it("no dia de convite, uma área nova ainda não praticada vira a missão, com motivo gentil", () => {
    const s = veteran(WED);
    const inv = newAreaInvite(s, content, WED);
    expect(inv).not.toBeNull();
    const top = rankNextSteps(s, content, WED)[0]!;
    expect(top.style).toBe(inv);
    expect(top.why).toBe("newArea");
    expect(top.reason).toMatch(/área nova/);
    expect(top.reason).not.toMatch(/atras|deveria|precisa|obrigat/i);
  });

  it("depois da primeira tarefa, a área sai do convite e entra no balanço normal", () => {
    const s = veteran(THU);
    s.completions.push({ id: "g", ts: THU - 3 * DAY, activityId: "h1", note: "", safety: false, repeat: false });
    expect(newAreasToMeet(s, content)).not.toContain("corpo");
    const top = rankNextSteps(s, content, THU)[0]!;
    expect(top.style).toBe("corpo"); // 1 registro, menos que as outras
    expect(top.why).toBe("style");
  });

  it("o convite gira entre as áreas que faltam e para quando todas foram conhecidas", () => {
    const s = veteran(WED);
    const seen = new Set([0, 1, 2, 3].map(w => newAreaInvite(s, content, WED + w * 7 * DAY)));
    expect(seen.size).toBe(4);
    s.completions.push(...["g1", "h1", "i1", "j1"].map((id, i) => ({ id: `n${i}`, ts: 1, activityId: id, note: "", safety: false, repeat: false })));
    expect(newAreaInvite(s, content, WED)).toBeNull();
  });

  it("a Meta de hoje continua com os mesmos três itens", () => {
    expect(dayPlan(veteran(WED), content, WED).map(i => i.kind)).toEqual(["mission", "mind", "idea"]);
  });

  it("marcar uma área nova em destaque faz as tarefas dela subirem em qualquer dia", () => {
    expect(prefsInput.safeParse({ priorities: ["comunica", "atencao"] }).success).toBe(true);
    expect(prefsInput.safeParse({ priorities: ["inventada"] }).success).toBe(false);
    const s = veteran(THU);
    s.profile.priorities = ["comunica"];
    const top = rankNextSteps(s, content, THU)[0]!;
    expect(top.style).toBe("comunica");
    expect(top.reason).toMatch(/áreas que você escolheu/);
    expect(recommend(s, content, "diaria", 2, THU).some(a => a.module === "G")).toBe(true);
  });

  it("com tudo marcado (as seis e as quatro), destaque não distingue nada", () => {
    const s = veteran(THU);
    s.profile.priorities = [...content.skills.map(k => k.id), "comunica", "corpo", "autocomp", "valores"];
    expect(prefsInput.safeParse({ priorities: s.profile.priorities }).success).toBe(true);
    expect(rankNextSteps(s, content, THU).some(x => x.why === "priority")).toBe(false);
  });
});
