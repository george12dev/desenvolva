import { describe, expect, it } from "vitest";
import { buildContent, DAY, NEW_CHARACTER, pickNextStep, practicedToday, rankNextSteps, prefsInput, styleCounts, targetDifficulty, NEXT_STEP_MAX, dayKey } from "../src";
import type { Experiment, UserState } from "../src";

const content = buildContent(null);
const NOW = Date.UTC(2026, 11, 10, 15);
const base = (): UserState => ({
  profile: { id: "u", name: "", priorities: ["atencao"], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});
const exp = (o: Partial<Experiment>): Experiment => ({ id: "x", ts: NOW - DAY, status: "concluido", situation: "s", prediction: "", beliefBefore: null, useBelief: false, safety: [], tryBehavior: "", plan: "", diff: 1, doneTs: NOW - DAY, facts: "", interp: "", happened: "", beliefAfter: null, learning: "", safetyDropped: false, planDay: null, ...o });
const PRESSURE = /atras|perdeu|deveria|precisa|obrigat|sequ[êe]ncia|streak|ansiedade|\bxp\b/i;

describe("próximo passo", () => {
  it("é determinístico: mesma entrada, mesma saída", () => {
    const a = rankNextSteps(base(), content, NOW);
    const b = rankNextSteps(base(), content, NOW);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(1);
    expect(a.length).toBeLessThanOrEqual(NEXT_STEP_MAX);
  });

  it("sempre devolve um único passo com uma frase do porquê", () => {
    const r = pickNextStep(base(), content, NOW);
    expect(r.step).not.toBeNull();
    expect(r.step!.reason.length).toBeGreaterThan(10);
    expect(r.step!.reason.length).toBeLessThan(140);
  });

  it("experimento com dia marcado só aparece a partir daquele dia", () => {
    const s = base();
    const today = dayKey(NOW, "America/Sao_Paulo"), tomorrow = dayKey(NOW + DAY, "America/Sao_Paulo");
    s.experiments.push(exp({ id: "fut", status: "planejado", doneTs: null, planDay: tomorrow }));
    expect(rankNextSteps(s, content, NOW).some(x => x.kind === "experiment")).toBe(false);
    expect(rankNextSteps(s, content, NOW + DAY)[0]).toMatchObject({ kind: "experiment", id: "fut" });
    s.experiments[0]!.planDay = today;
    expect(rankNextSteps(s, content, NOW)[0]).toMatchObject({ kind: "experiment", id: "fut" });
  });

  it("coisas em andamento vêm primeiro: experimento planejado, missão e degrau do chefe", () => {
    const s = base();
    s.experiments.push(exp({ id: "p1", status: "planejado", doneTs: null }));
    s.quests.push({ activityId: "a1", status: "active", ts: NOW - DAY });
    s.rpg.bosses.push({ id: "b1", ts: 1, region: "vale", title: "Fazer uma pergunta numa reunião", steps: [{ text: "Anotar", doneTs: 1, experimentId: null }, { text: "Comentar no chat", doneTs: null, experimentId: null }], defeatedTs: null });
    const r = rankNextSteps(s, content, NOW);
    expect(r.slice(0, 3).map(x => x.kind)).toEqual(["experiment", "quest", "boss"]);
    expect(r[2]).toMatchObject({ id: "b1", step: 1, title: "Comentar no chat" });
    expect(r.slice(3).some(x => x.id === "a1")).toBe(false);
  });

  it("missões deixadas para depois não aparecem nem como sugestão nova", () => {
    const s = base(); s.quests.push({ activityId: "a1", status: "later", ts: 1 });
    expect(rankNextSteps(s, content, NOW).some(x => x.id === "a1")).toBe(false);
  });

  it("com o RPG escondido, chefes ficam de fora", () => {
    const s = base(); s.profile.rpgHidden = true;
    s.rpg.bosses.push({ id: "b1", ts: 1, region: "vale", title: "T", steps: [{ text: "a", doneTs: null, experimentId: null }], defeatedTs: null });
    expect(rankNextSteps(s, content, NOW).some(x => x.kind === "boss")).toBe(false);
  });

  it("outra sugestão passa para a próxima opção e volta ao início", () => {
    const s = base();
    const list = rankNextSteps(s, content, NOW);
    const day = dayKey(NOW, s.profile.timezone);
    const seen = list.map((_, n) => { s.profile.reroll = { day, n }; return pickNextStep(s, content, NOW).step!.id; });
    expect(seen).toEqual(list.map(x => x.id));
    expect(new Set(seen).size).toBe(list.length);
    s.profile.reroll = { day, n: list.length };
    expect(pickNextStep(s, content, NOW).index).toBe(0);
    s.profile.reroll = { day: "2000-01-01", n: 3 }; // contador de outro dia não vale
    expect(pickNextStep(s, content, NOW).index).toBe(0);
  });

  it("as opções variam de estilo, para que outra sugestão seja de fato outra", () => {
    const styles = rankNextSteps(base(), content, NOW).map(x => x.style);
    expect(new Set(styles).size).toBeGreaterThanOrEqual(4);
  });

  it("puxa o estilo menos praticado no último mês", () => {
    const s = base(); s.profile.priorities = [];
    for (let i = 0; i < 6; i++) s.mindfulness.push({ id: `m${i}`, ts: NOW - (i + 3) * DAY, practiceId: "m1", plannedSecs: 300, secs: 300, note: "" });
    expect(styleCounts(s, content, NOW).mindful).toBe(6);
    const top = rankNextSteps(s, content, NOW)[0];
    expect(top.style).not.toBe("mindful");
    expect(top.why).toBe("style");
  });

  it("não repete o que foi feito ontem e sugere revisitar o que faz tempo", () => {
    const s = base(); s.profile.priorities = []; s.profile.difficulty = 1;
    const daily = content.activities.filter(a => a.period === "diaria" && a.diff === 1);
    // tudo já feito há pouco, menos uma prática feita há 20 dias
    for (const a of daily) s.completions.push({ id: a.id, ts: NOW - DAY / 2, activityId: a.id, note: "", safety: false, repeat: false });
    for (const p of content.practices) s.mindfulness.push({ id: p.id, ts: NOW - DAY / 2, practiceId: p.id, plannedSecs: 300, secs: 300, note: "" });
    const old = daily[0];
    s.completions.find(c => c.activityId === old.id)!.ts = NOW - 20 * DAY;
    const top = rankNextSteps(s, content, NOW)[0];
    expect(top.id).toBe(old.id);
    expect(top.why).toBe("revisit");
    expect(top.reason).toContain("20 dias");
  });

  it("nunca sugere acima da dificuldade escolhida", () => {
    for (const d of [1, 2]) {
      const s = base(); s.profile.difficulty = d;
      const fresh = rankNextSteps(s, content, NOW).filter(x => x.kind === "activity" || x.kind === "mind");
      expect(fresh.every(x => x.diff <= d)).toBe(true);
    }
  });

  it("depois de uma pausa fica mais leve, sem cobrança", () => {
    const s = base(); s.profile.difficulty = 3;
    s.xp.push({ id: "t", ts: NOW - 40 * DAY, amount: 10, type: "pratica", label: "", src: "act", ref: "a1", skills: [] });
    expect(targetDifficulty(s, NOW)).toEqual({ diff: 2, gentle: "pause" });
    const top = rankNextSteps(s, content, NOW)[0];
    expect(top.diff).toBeLessThanOrEqual(2);
    expect(top.why).toBe("gentle");
  });

  it("se o último experimento foi marcado como difícil, sugere algo mais leve", () => {
    const s = base(); s.profile.difficulty = 2;
    s.experiments.push(exp({ diff: 3 }));
    expect(targetDifficulty(s, NOW)).toEqual({ diff: 1, gentle: "hard" });
    const fresh = rankNextSteps(s, content, NOW).filter(x => x.kind === "activity" || x.kind === "mind");
    expect(fresh.every(x => x.diff === 1)).toBe(true);
  });

  it("dá um empurrão ao que avança uma missão de mentor em andamento", () => {
    const s = base(); s.profile.priorities = [];
    s.rpg.quests.lia = { startedTs: NOW - DAY, doneTs: null };
    const top = rankNextSteps(s, content, NOW)[0];
    expect(top.kind).toBe("mind");
    expect(rankNextSteps(s, content, NOW).some(x => x.why === "mentor")).toBe(true);
  });

  it("não lê crença nem ansiedade: mudar esses campos não muda a sugestão", () => {
    const a = base(); a.experiments.push(exp({ beliefBefore: 90, beliefAfter: 90, useBelief: true }));
    const b = base(); b.experiments.push(exp({ beliefBefore: 90, beliefAfter: 10, useBelief: true }));
    expect(rankNextSteps(a, content, NOW)).toEqual(rankNextSteps(b, content, NOW));
  });

  it("os textos não cobram nem falam de XP ou ansiedade", () => {
    const s = base();
    s.xp.push({ id: "t", ts: NOW - 90 * DAY, amount: 10, type: "pratica", label: "", src: "act", ref: "a1", skills: [] });
    s.completions.push({ id: "c", ts: NOW - 90 * DAY, activityId: "a1", note: "", safety: false, repeat: false });
    s.experiments.push(exp({ id: "p", status: "planejado", doneTs: null }));
    s.quests.push({ activityId: "a2", status: "active", ts: 1 });
    s.rpg.bosses.push({ id: "b", ts: 1, region: "vale", title: "T", steps: [{ text: "a", doneTs: null, experimentId: null }], defeatedTs: null });
    s.rpg.quests.lia = { startedTs: 1, doneTs: null };
    for (const x of rankNextSteps(s, content, NOW)) expect(x.reason).not.toMatch(PRESSURE);
  });

  it("aceita uma pontuação extra opcional (ponto de extensão) sem mudar o resto", () => {
    const s = base();
    const pick = content.practices[content.practices.length - 1].id;
    const r = rankNextSteps(s, content, NOW, { extraScore: c => (c.id === pick ? 100 : 0) });
    expect(r[0].id).toBe(pick);
    expect(r[0].reason.length).toBeGreaterThan(10);
  });
});

describe("todas as áreas em destaque", () => {
  it("dá para marcar as seis áreas (ou nenhuma)", () => {
    const all = content.skills.map(k => k.id);
    expect(prefsInput.safeParse({ priorities: all }).success).toBe(true);
    expect(prefsInput.safeParse({ priorities: [] }).success).toBe(true);
  });

  it("com todas marcadas, nenhuma sugestão usa 'prioridade' como motivo", () => {
    const s = base();
    s.profile.priorities = content.skills.map(k => k.id);
    expect(rankNextSteps(s, content, NOW).some(x => x.why === "priority")).toBe(false);
  });
});

describe("missão do dia feita", () => {
  it("conta só práticas concluídas hoje, no fuso da pessoa", () => {
    const s = base();
    expect(practicedToday(s, NOW)).toBe(0);
    s.completions.push({ activityId: "a1", ts: NOW - DAY } as never);
    s.reads["l1"] = NOW;
    expect(practicedToday(s, NOW)).toBe(0);
    s.completions.push({ activityId: "a2", ts: NOW - 60_000 } as never);
    s.mindfulness.push({ practiceId: "m1", ts: NOW - 30_000 } as never);
    s.experiments.push(exp({ id: "e1", doneTs: NOW - 1000 }), exp({ id: "e2", status: "planejado", doneTs: null, ts: NOW }));
    expect(practicedToday(s, NOW)).toBe(3);
  });
});
