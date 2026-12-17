import { describe, expect, it } from "vitest";
import { activeTrail, buildContent, FOCUS_TRAILS, dayPlan, EMPTY_GUIDE, guideQueue, NEW_CHARACTER, MONSTERS, TRAIL_KEY, TRAILS, trailStatus, trailSteps, DAY } from "../src";
import type { Trail, UserState } from "../src";

const content = buildContent(null);
const NOW = Date.UTC(2026, 11, 14, 15); // meio-dia em São Paulo
const base = (): UserState => ({
  profile: { id: "u", name: "", priorities: [], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});
const T = TRAILS[0];
const start = (s: UserState, t: Trail, ts: number) => { s.trails = { ...s.trails, [TRAIL_KEY + t.id]: { startedTs: ts, activeTs: ts, pausedTs: null, doneTs: null } }; };
const mind = (s: UserState, ts: number) => s.mindfulness.push({ id: `m${ts}`, ts, practiceId: "m1", plannedSecs: 60, secs: 60, note: "" });
const thought = (s: UserState, ts: number) => s.rpg.thoughts.push({ id: `t${ts}`, ts, monsterId: "", thought: "", response: "x", kind: "acao" });

describe("formato das trilhas (para as threads de conteúdo)", () => {
  it("toda trilha tem 3 etapas, ~10 passos, termina num chefe e só usa ids que existem", () => {
    const ids = new Set([...content.activities, ...content.practices, ...content.lessons, ...content.stoic].map(x => x.id));
    const monsters = new Set(MONSTERS.map(m => m.id));
    expect(new Set(TRAILS.map(t => t.id)).size).toBe(TRAILS.length);
    for (const t of TRAILS) {
      // 3 etapas clássicas, ou um plano de 4 semanas (docs/specs/olhar-4-semanas.md)
      const names = t.stages.map(g => g.name);
      if (names.length === 4) names.forEach((n, i) => expect(n.startsWith(`Semana ${i + 1}`), n).toBe(true));
      else expect(names).toEqual(["Entender", "Treinar em casa", "Na vida real"]);
      const steps = trailSteps(t);
      expect(steps.length).toBeGreaterThanOrEqual(8);
      expect(steps.length).toBeLessThanOrEqual(12);
      expect(steps.at(-1)!.cond.k).toBe("boss");
      expect(t.boss.steps.length).toBeGreaterThanOrEqual(3);
      expect(t.boss.steps.length).toBeLessThanOrEqual(5);
      for (const x of steps) {
        const c = x.cond;
        if (c.k === "read") expect(ids.has(c.id), c.id).toBe(true);
        if ((c.k === "act" || c.k === "mind") && c.ids) for (const id of c.ids) expect(ids.has(id), id).toBe(true);
        if (c.k === "thought" && c.ids) for (const id of c.ids) expect(monsters.has(id), id).toBe(true);
      }
    }
  });
  it("textos sem cobrança, sem prazo e sem contato visual forçado", () => {
    const all = TRAILS.flatMap(t => [t.name, t.goal, ...t.intro, t.farewell, ...trailSteps(t).flatMap(x => [x.title, x.text])]).join(" ");
    expect(all).not.toMatch(/atras|deveria|obrigat|sequ[êe]ncia|streak|olho no olho|contato visual|prazo final/i);
  });
});

describe("motor das trilhas", () => {
  it("passos contam em ordem e só o que foi feito depois do passo anterior", () => {
    const s = base();
    start(s, T, 1000);
    expect(trailStatus(s, T, s.trails![TRAIL_KEY + T.id]).step).toBe(0);
    // os passos 1 e 2 são lições: já lidas antes contam na hora
    s.reads.l1 = 10; s.reads.l13 = 2000;
    // pausa feita antes do pensamento não serve para o passo 4 (pausa), que vem depois
    mind(s, 2500);
    thought(s, 3000);
    let st = trailStatus(s, T, s.trails![TRAIL_KEY + T.id]);
    expect(st.step).toBe(3);
    expect(st.stage).toBe(1);
    mind(s, 3500);
    st = trailStatus(s, T, s.trails![TRAIL_KEY + T.id]);
    expect(st.step).toBe(4);
    expect(st.doneAt.slice(0, 4).every(x => x != null)).toBe(true);
  });
  it("uma prática não vale por dois passos iguais seguidos", () => {
    const t: Trail = { ...T, stages: [{ name: "Entender", steps: [{ title: "a", text: "", cond: { k: "mind", n: 1 } }, { title: "b", text: "", cond: { k: "mind", n: 1 } }] }, T.stages[1], T.stages[2]] };
    const s = base();
    start(s, t, 1000);
    mind(s, 1500);
    expect(trailStatus(s, t, s.trails![TRAIL_KEY + t.id]).step).toBe(1);
    mind(s, 1600);
    expect(trailStatus(s, t, s.trails![TRAIL_KEY + t.id]).step).toBe(2);
  });
  it("repetir um passo já feito não faz a trilha voltar (docs/specs/repetir-passo-da-trilha.md)", () => {
    const s = base();
    start(s, T, 1000);
    s.reads.l1 = 10; s.reads.l13 = 2000;
    thought(s, 3000);
    mind(s, 3500);
    const before = trailStatus(s, T, s.trails![TRAIL_KEY + T.id]);
    expect(before.step).toBe(4);
    // repete o pensamento (passo 3) e a pausa (passo 4) depois
    thought(s, 5000);
    mind(s, 5100);
    const after = trailStatus(s, T, s.trails![TRAIL_KEY + T.id]);
    expect(after.step).toBe(4);
    expect(after.doneAt.slice(0, 4)).toEqual(before.doneAt.slice(0, 4));
    // trilha concluída continua concluída
    s.trails![TRAIL_KEY + T.id].doneTs = 6000;
    mind(s, 7000);
    expect(trailStatus(s, T, s.trails![TRAIL_KEY + T.id]).done).toBe(true);
  });
  it("uma trilha ativa por vez; pausada não é ativa; voltar mantém os passos feitos", () => {
    const s = base();
    const other: Trail = { ...T, id: "outra" };
    start(s, T, 1000);
    s.reads.l1 = 500;
    start(s, other, 2000);
    s.trails![TRAIL_KEY + T.id].pausedTs = 2000;
    expect(activeTrail(s, [T, other])?.id).toBe("outra");
    s.trails![TRAIL_KEY + other.id].pausedTs = 3000;
    expect(activeTrail(s, [T, other])).toBeNull();
    s.trails![TRAIL_KEY + T.id].activeTs = 4000;
    expect(activeTrail(s, [T, other])?.id).toBe(T.id);
    expect(trailStatus(s, T, s.trails![TRAIL_KEY + T.id]).step).toBe(1);
  });
});

describe("trilha na meta de hoje", () => {
  it("trilha começada hoje entra só amanhã (a meta não muda no meio do dia)", () => {
    const s = base();
    const before = dayPlan(s, content, NOW).map(x => x.kind);
    start(s, T, NOW - 1000);
    expect(dayPlan(s, content, NOW).map(x => x.kind)).toEqual(before);
    expect(dayPlan(s, content, NOW + DAY).some(x => x.kind === "trail")).toBe(true);
  });
  it("fica fixa no passo do começo do dia e marca feito com qualquer avanço; pausar hoje não tira o item", () => {
    const s = base();
    start(s, T, NOW - 3 * DAY);
    s.reads.l1 = NOW - 3 * DAY; // passo 1 feito antes de hoje
    let item = dayPlan(s, content, NOW).find(x => x.kind === "trail")!;
    expect(item).toMatchObject({ title: trailSteps(T)[1].title, done: false });
    s.reads.l13 = NOW - 1000;
    thought(s, NOW - 500); // avançou dois passos hoje
    item = dayPlan(s, content, NOW).find(x => x.kind === "trail")!;
    expect(item).toMatchObject({ title: trailSteps(T)[1].title, done: true });
    s.trails![TRAIL_KEY + T.id].pausedTs = NOW - 100;
    expect(dayPlan(s, content, NOW).find(x => x.kind === "trail")?.done).toBe(true);
    expect(dayPlan(s, content, NOW + DAY).some(x => x.kind === "trail")).toBe(false);
  });
});

describe("guia", () => {
  const ninaDone = (s: UserState) => {
    s.rpg.quests.nina = { startedTs: 1, doneTs: 10 };
    s.completions.push({ id: "c", ts: 2, activityId: "a1", note: "", safety: false, repeat: false });
    mind(s, 3); thought(s, 4);
  };
  it("depois do Campo de Treino convida para as trilhas, e não oferece missões novas de mentores de região", () => {
    const s = base();
    ninaDone(s);
    const mem = { ...EMPTY_GUIDE, seen: [], heard: ["nina"], later: {} };
    const q = guideQueue(s, mem, "2026-12-14");
    expect(q[0].id).toBe("intro:trilhas");
    expect(q.some(t => t.id.startsWith("missao:") && t.stage === "falar")).toBe(false);
    start(s, T, 20);
    expect(guideQueue(s, mem, "2026-12-14").some(t => t.id === "intro:trilhas")).toBe(false);
  });
  it("quem já aceitou uma missão de mentor termina normalmente", () => {
    const s = base();
    ninaDone(s);
    s.rpg.quests.lia = { startedTs: 20, doneTs: null };
    const q = guideQueue(s, { ...EMPTY_GUIDE, seen: [], heard: ["nina"], later: {} }, "2026-12-14");
    expect(q.some(t => t.id === "missao:lia")).toBe(true);
  });
});

describe("Olhar livre em 4 semanas (docs/specs/olhar-4-semanas.md)", () => {
  const t = TRAILS.find(x => x.id === "olhar-livre")!;
  it("existe, está no foco e tem uma etapa por semana", () => {
    expect(t).toBeTruthy();
    expect(FOCUS_TRAILS).toContain("olhar-livre");
    expect(t.stages).toHaveLength(4);
    expect(t.area).toBe("atencao");
  });
  it("usa o que já existe: deixar o olhar passear, atenção para fora, previsão e como foi", () => {
    const conds = trailSteps(t).map(x => x.cond);
    const acts = conds.flatMap(c => (c.k === "act" ? c.ids ?? [] : []));
    expect(acts).toEqual(expect.arrayContaining(["a7", "a18", "a17", "a19"]));
    expect(conds.some(c => c.k === "expPlanned")).toBe(true);
    expect(conds.some(c => c.k === "expDone")).toBe(true);
  });
  it("sem regra de postura e sem nota ao olhar", () => {
    const all = [t.name, t.goal, ...t.intro, t.farewell, ...t.boss.steps, ...trailSteps(t).flatMap(x => [x.title, x.text])].join(" ");
    expect(all).not.toMatch(/postura|nota|olhar certo|olhar nos olhos/i);
  });
});
