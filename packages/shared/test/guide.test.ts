import { describe, expect, it } from "vitest";
import { EMPTY_GUIDE, MENTOR_BY_ID, questStatus, guideDay, guideDayPin, guideMarks, guideNow, guideQueue, INTROS, MENTORS, NEW_CHARACTER, questLog, shownWindows } from "../src";
import type { GuideMemory, UserState } from "../src";

const base = (): UserState => ({
  profile: { id: "u", name: "", priorities: [], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});
const mem = (m: Partial<GuideMemory> = {}): GuideMemory => ({ ...EMPTY_GUIDE, seen: [], heard: [], later: {}, ...m });
const TODAY = "2026-12-11";
const PRESSURE = /atras|perdeu|deveria|obrigat|sequ[êe]ncia|streak|\bxp\b|ansiedade (menor|baixou)/i;

const ninaDone = (s: UserState) => {
  s.rpg.quests.nina = { startedTs: 1, doneTs: 10 };
  s.completions.push({ id: "c", ts: 2, activityId: "a1", note: "", safety: false, repeat: false });
  s.mindfulness.push({ id: "m", ts: 3, practiceId: "m1", plannedSecs: 60, secs: 60, note: "" });
  s.rpg.thoughts.push({ id: "t", ts: 4, monsterId: "remoedor", thought: "", response: "x", kind: "acao" });
};

describe("guia da jornada pelos NPCs", () => {
  it("começa pela Nina, com ! e a oferta de aceitar a missão", () => {
    const t = guideNow(base(), mem(), TODAY)!;
    expect(t.npc.id).toBe("nina");
    expect(t).toMatchObject({ mark: "!", stage: "falar", action: { k: "accept", mentor: "nina" } });
    expect(guideMarks(base(), mem(), TODAY)).toEqual({ nina: "!" });
  });

  it("depois de aceitar, mostra a tarefa atual e o que abre", () => {
    const s = base();
    s.rpg.quests.nina = { startedTs: 1, doneTs: null };
    const t = guideNow(s, mem(), TODAY)!;
    expect(t).toMatchObject({ stage: "fazer", mark: null, action: { k: "today" } });
    s.completions.push({ id: "c", ts: 2, activityId: "a1", note: "", safety: false, repeat: false });
    expect(guideNow(s, mem(), TODAY)!.lines[0]).toMatch(/Tarefa 2 de 3/);
  });

  it("no Campo de Treino, o que você fez antes de aceitar já conta; nos outros mentores, só depois", () => {
    const s = base();
    // a meta de hoje põe a tarefa antes da conversa com a Nina: quem segue a ordem não ouve "faça uma tarefa" de novo
    s.completions.push({ id: "c", ts: 5, activityId: "a1", note: "", safety: false, repeat: false });
    s.rpg.quests.nina = { startedTs: 10, doneTs: null };
    expect(guideNow(s, mem(), TODAY)!.lines[0]).toMatch(/Tarefa 2 de 3/);
    s.mindfulness.push({ id: "m", ts: 6, practiceId: "m1", plannedSecs: 60, secs: 60, note: "" });
    s.rpg.quests.lia = { startedTs: 10, doneTs: null };
    expect(questStatus(s, MENTOR_BY_ID.lia, s.rpg.quests.lia).progress[0].have).toBe(0);
  });

  it("as falas não têm gênero nem repetem o nome da tarefa", () => {
    const t = guideNow(base(), mem(), TODAY)!;
    expect(t.lines.join(" ")).not.toMatch(/bem-vindo|sozinho\b/i);
    expect(t.lines[1]).toContain("“Primeiro passo”");
  });

  it("terminada a missão, pede para voltar (?) e só some depois de receber", () => {
    const s = base();
    ninaDone(s);
    expect(guideNow(s, mem(), TODAY)).toMatchObject({ stage: "voltar", mark: "?", action: { k: "claim", mentor: "nina" } });
    expect(guideMarks(s, mem(), TODAY).nina).toBe("?");
    expect(guideNow(s, mem({ heard: ["nina"] }), TODAY)!.id).not.toBe("missao:nina");
  });

  it("apresentações somem quando a parte já foi usada ou dispensada", () => {
    const s = base();
    ninaDone(s);
    expect(guideNow(s, mem({ heard: ["nina"] }), TODAY)!.id).toBe("intro:trilhas"); // depois do Campo de Treino, as trilhas
    expect(guideNow(s, mem({ heard: ["nina"], seen: ["trilhas"] }), TODAY)!.id).toBe("intro:habilidades"); // o Kit de bolso, depois da primeira prática
    const m = mem({ heard: ["nina"], seen: ["trilhas", "habilidades"] });
    expect(guideNow(s, m, TODAY)!.id).toBe("intro:biblioteca");
    s.reads.l1 = 1;
    // missões novas de mentores de região viraram trilhas (docs/specs/trilhas.md)
    expect(guideNow(s, m, TODAY)!.id).toBe("intro:estima");
  });

  it("'agora não' adia só até amanhã", () => {
    const s = base();
    const later = mem({ later: { "missao:nina": TODAY } });
    expect(guideNow(s, later, TODAY)!.id).not.toBe("missao:nina");
    expect(guideNow(s, later, "2026-12-12")!.id).toBe("missao:nina");
  });

  it("a tarefa de outro mentor não trava o tutorial", () => {
    const s = base();
    ninaDone(s);
    s.rpg.quests.lia = { startedTs: 20, doneTs: null };
    const q = guideQueue(s, mem({ heard: ["nina"], seen: ["trilhas", "habilidades"] }), TODAY);
    expect(q[0].id).toBe("intro:biblioteca");
    expect(q[q.length - 1].id).toBe("missao:lia");
  });

  it("sem nada novo, o guia lembra da meta de hoje; com o RPG discreto, some", () => {
    const s = base();
    const all = mem({ seen: INTROS.map(i => i.id), heard: MENTORS.map(m => m.id), later: Object.fromEntries(MENTORS.map(m => [`missao:${m.id}`, TODAY])) });
    expect(guideNow(s, all, TODAY)).toMatchObject({ stage: "livre", action: { k: "today" } });
    s.profile.rpgHidden = true;
    expect(guideNow(s, mem(), TODAY)).toBeNull();
  });

  it("diário de missões mostra a oferta e as aceitas, com a etapa", () => {
    const s = base();
    expect(questLog(s, mem(), TODAY).map(e => [e.mentor.id, e.stage])).toEqual([["nina", "falar"]]);
    s.rpg.quests.nina = { startedTs: 1, doneTs: null };
    expect(questLog(s, mem(), TODAY)[0]).toMatchObject({ stage: "fazer", task: { title: "Primeiro passo", need: 1 } });
  });

  it("a barra mostra as janelas conforme os NPCs apresentam (ou todas, se pedir)", () => {
    const s = base();
    expect(shownWindows(s, mem())).toEqual(["habilidades", "missoes", "mapa"]);
    ninaDone(s);
    expect(shownWindows(s, mem({ heard: ["nina"] }))).toEqual(expect.arrayContaining(["bestiario"]));
    expect(shownWindows(s, mem({ heard: ["nina"] }))).not.toContain("mochila"); // a Mochila saiu
    expect(shownWindows(base(), mem({ allWindows: true }))).toHaveLength(4);
  });

  it("os textos não cobram", () => {
    for (const i of INTROS) expect(i.lines.join(" ")).not.toMatch(PRESSURE);
    const s = base();
    for (const st of [mem(), mem({ heard: ["nina"] })]) for (const t of guideQueue(s, st, TODAY)) expect(`${t.lines.join(" ")} ${t.pointer}`).not.toMatch(PRESSURE);
  });
});

describe("conversa do NPC na meta de hoje", () => {
  it("entra como item do dia com a conversa de agora e fica fixa até o dia virar", () => {
    const s = base();
    const d = guideDay(s, mem(), TODAY)!;
    expect(d).toMatchObject({ done: false, title: "Fale com Instrutora Nina no Campo de Treino", talk: { id: "missao:nina", stage: "falar" } });
    expect(d.title).not.toMatch(PRESSURE);
    // aceitar a missão já conta; o item segue com o mesmo título
    s.rpg.quests.nina = { startedTs: 1, doneTs: null };
    const after = guideDay(s, mem({ day: d.pin }), TODAY)!;
    expect(after).toMatchObject({ done: true, title: d.title, talk: { stage: "fazer" } });
    // no dia seguinte, a conversa de agora vira o novo item
    expect(guideDay(s, mem({ day: d.pin }), "2026-12-12")).toMatchObject({ done: false, talk: { stage: "fazer" }, title: "Tarefa de Instrutora Nina: Primeiro passo" });
  });

  it("uma tarefa conta com qualquer avanço, e voltar para receber conta ao receber", () => {
    const s = base();
    s.rpg.quests.nina = { startedTs: 1, doneTs: null };
    const d = guideDay(s, mem(), TODAY)!;
    s.completions.push({ id: "c", ts: 2, activityId: "a1", note: "", safety: false, repeat: false });
    expect(guideDay(s, mem({ day: d.pin }), TODAY)!.done).toBe(true);
    const s2 = base(); ninaDone(s2);
    const v = guideDay(s2, mem(), TODAY)!;
    expect(v.talk.stage).toBe("voltar");
    expect(guideDay(s2, mem({ day: v.pin }), TODAY)!.done).toBe(false);
    expect(guideDay(s2, mem({ day: v.pin, heard: ["nina"] }), TODAY)!.done).toBe(true);
  });

  it("sem conversa pendente ou com o RPG discreto, não há item", () => {
    const s = base();
    s.profile.rpgHidden = true;
    expect(guideDay(s, mem(), TODAY)).toBeNull();
  });

  it("meta de hoje já completa: a conversa não entra nem reabre a meta", () => {
    const s = base();
    expect(guideDay(s, mem(), TODAY, true)).toBeNull();
    const pin = guideDayPin(s, mem(), TODAY, true)!;
    expect(pin).toMatchObject({ date: TODAY, id: "" });
    // mesmo depois, com a meta "incompleta" de novo, a conversa não volta para o dia
    expect(guideDay(s, mem({ day: pin }), TODAY, false)).toBeNull();
    // no dia seguinte volta ao normal
    expect(guideDay(s, mem({ day: pin }), "2026-12-12", false)).not.toBeNull();
  });

  it("conversa guardada antes da regra: com o resto da meta feito, sai da meta até ser feita", () => {
    const s = base();
    const { v: _v, ...old } = guideDay(s, mem(), TODAY)!.pin;
    expect(guideDay(s, mem({ day: old }), TODAY, true)).toBeNull();
    expect(guideDay(s, mem({ day: old }), TODAY, false)).not.toBeNull();
    // guardada já com a regra (a meta não estava completa): continua na meta
    const pin = guideDayPin(s, mem(), TODAY, false)!;
    expect(guideDay(s, mem({ day: pin }), TODAY, true)).not.toBeNull();
  });
});
