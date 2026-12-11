import { describe, expect, it } from "vitest";
import { buildContent, ITEMS, markSeen, MARK_LABEL, NEW_CHARACTER, placeMarks, visibleMarks } from "../src";
import type { UserState } from "../src";

const content = buildContent(null);
const NOW = Date.UTC(2026, 11, 10, 15);
const base = (): UserState => ({
  profile: { id: "u", name: "", priorities: ["atencao"], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});
const show = (s: UserState, seen = {}, rested = false) => visibleMarks(placeMarks(s, content, { now: NOW, rested }), seen);

describe("sinalizadores das abas", () => {
  it("no começo, só o Início avisa", () => {
    expect(show(base())).toEqual(["inicio"]);
  });

  it("o Início some quando o dia começa ou quando você escolhe parar", () => {
    const s = base();
    expect(show(s, {}, true)).toEqual([]);
    s.mindfulness.push({ id: "m", ts: NOW - 1000, practiceId: "x", plannedSecs: 60, secs: 60, note: "" });
    expect(show(s)).not.toContain("inicio");
  });

  it("Treinar e Laboratório avisam do que espera por você, e somem depois de vistos", () => {
    const s = base();
    s.quests.push({ activityId: "a1", status: "active", ts: 1 });
    s.experiments.push({ id: "e1", ts: 1, status: "planejado" } as never);
    const sigs = placeMarks(s, content, { now: NOW });
    expect(show(s)).toEqual(expect.arrayContaining(["treinar", "laboratorio"]));
    const seen = { treinar: markSeen(undefined, sigs.treinar), laboratorio: markSeen(undefined, sigs.laboratorio) };
    expect(show(s, seen)).not.toContain("treinar");
    expect(show(s, seen)).not.toContain("laboratorio");
    // algo novo traz o sinal de volta
    s.experiments.push({ id: "e2", ts: 2, status: "planejado" } as never);
    expect(show(s, seen)).toContain("laboratorio");
    // e "para depois" não conta como pendente
    expect(placeMarks({ ...base(), quests: [{ activityId: "a1", status: "later", ts: 1 }] }, content, { now: NOW }).treinar).toBe("");
  });

  it("item novo avisa na Mochila e em Equipar; equipar tira o de Equipar", () => {
    const s = base();
    const it = ITEMS[0];
    s.rpg.items[it.id] = 1;
    expect(show(s)).toEqual(expect.arrayContaining(["mochila", "equipamento"]));
    const sigs = placeMarks(s, content, { now: NOW });
    expect(show(s, { mochila: sigs.mochila })).not.toContain("mochila");
    s.rpg.equipment.x = it.id;
    expect(placeMarks(s, content, { now: NOW }).equipamento).toBe("");
  });

  it("pontos livres com habilidade pronta avisam em Habilidades; Aprendiz nível 10 avisa na Jornada", () => {
    const s = base();
    s.xp.push({ id: "x", ts: 1, amount: 5000, type: "missao", src: "t", skill: "atencao" } as never);
    const m = show(s);
    expect(m).toContain("jornada");
    expect(m).toContain("habilidades");
  });

  it("com o RPG discreto, só as abas principais avisam", () => {
    const s = base();
    s.profile.rpgHidden = true;
    s.rpg.items[ITEMS[0].id] = 1;
    s.xp.push({ id: "x", ts: 1, amount: 5000, type: "missao", src: "t", skill: "atencao" } as never);
    expect(show(s)).toEqual(["inicio"]);
  });

  it("os textos não cobram", () => {
    for (const t of Object.values(MARK_LABEL)) expect(t).not.toMatch(/atras|perdeu|deveria|obrigat|sequ[êe]ncia|streak|\bxp\b/i);
  });
});
