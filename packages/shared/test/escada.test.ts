import { describe, expect, it } from "vitest";
import { buildContent, challenges, dayPlan, ladder, ladderCurrent, ladderOptions, NEW_CHARACTER, pickNextStep } from "../src";
import type { UserState } from "../src";

const content = buildContent(null);
const NOW = Date.UTC(2026, 11, 15, 15);
const base = (): UserState => ({
  profile: { id: "u", name: "", priorities: ["atencao"], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, achievements: {}, rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});
const done = (s: UserState, ids: string[]) => ids.forEach((id, i) => s.completions.push({ id: `c${i}`, ts: NOW - 5 * 86400000, activityId: id, note: "", safety: false, repeat: false }));
const of = (d: number) => challenges(content).filter(a => a.diff === d);

describe("escada de desafios (docs/specs/escada-de-desafios.md)", () => {
  it("começa no degrau 1, com os de cima fechados", () => {
    const r = ladder(base(), content);
    expect(r.map(x => x.open)).toEqual([true, false, false]);
    expect(ladderCurrent(r, null)).toBe(1);
    expect(ladderCurrent(r, 3)).toBe(1); // degrau guardado mas fechado: fica no mais alto aberto
  });

  it("abre o próximo degrau só com 3 desafios diferentes feitos no de baixo, e subir é escolha", () => {
    const s = base();
    const l = of(1);
    done(s, [l[0].id, l[0].id, l[1].id]);
    expect(ladder(s, content)[1].open).toBe(false); // repetir o mesmo não conta duas vezes
    done(s, [l[2].id]);
    const r = ladder(s, content);
    expect(r[1].open).toBe(true);
    expect(ladderCurrent(r, null)).toBe(1); // não sobe sozinho
    expect(ladderCurrent(r, 2)).toBe(2);
    expect(ladderCurrent(r, 1)).toBe(1); // descer sempre vale
  });

  it("mostra 3 desafios do degrau, primeiro os ainda não feitos, fixos no dia", () => {
    const s = base();
    const l = of(1);
    done(s, [l[0].id]);
    const a = ladderOptions(s, content, 1, NOW);
    expect(a).toHaveLength(3);
    expect(a.every(x => x.diff === 1)).toBe(true);
    expect(a.map(x => x.id)).not.toContain(l[0].id);
    expect(ladderOptions(s, content, 1, NOW + 1000).map(x => x.id)).toEqual(a.map(x => x.id));
  });

  it("o desafio escolhido vira a tarefa do dia, e só naquele dia", () => {
    const s = base();
    const pick = of(1)[3];
    s.profile.reroll = { day: "2026-12-15", n: 0, pick: pick.id };
    const p = dayPlan(s, content, NOW);
    expect(p[0].kind).toBe("mission");
    expect(p[0].id).toBe(pick.id);
    expect(p[0].step?.why).toBe("picked");
    expect(pickNextStep(s, content, NOW + 86400000).step?.why).not.toBe("picked"); // no dia seguinte, volta ao normal
    s.profile.reroll = { day: "2026-12-15", n: 1 }; // "outra sugestão" desfaz
    expect(dayPlan(s, content, NOW)[0].step?.why).not.toBe("picked");
  });

  it("depois de feito, o desafio escolhido não volta como \"mais uma\" (não dá para repetir sem fim)", () => {
    const s = base();
    const pick = of(1)[3];
    s.profile.reroll = { day: "2026-12-15", n: 0, pick: pick.id };
    s.completions.push({ id: "hoje", ts: NOW - 3600000, activityId: pick.id, note: "", safety: false, repeat: false });
    // a meta de hoje continua igual, agora marcada como feita
    const p = dayPlan(s, content, NOW);
    expect(p[0].id).toBe(pick.id);
    expect(p[0].done).toBe(true);
    // a sugestão de "mais uma" é outra coisa, nunca algo já feito hoje
    const next = pickNextStep(s, content, NOW).step;
    expect(next?.id).not.toBe(pick.id);
    expect(next?.why).not.toBe("picked");
  });

  it("seus lugares vêm primeiro entre os não feitos, sem esconder nenhum (docs/specs/meus-lugares.md)", () => {
    const s = base();
    const show = of(2).filter(a => a.ctx === "show");
    expect(show.length).toBeGreaterThan(0);
    const a = ladderOptions(s, content, 2, NOW, 0, ["show"]);
    expect(a.slice(0, show.length).every(x => x.ctx === "show")).toBe(true);
    done(s, show.map(x => x.id));
    expect(ladderOptions(s, content, 2, NOW, 0, ["show"]).some(x => x.ctx === "show")).toBe(false); // feitos vão para o fim
    expect(ladderOptions(base(), content, 2, NOW, 0, []).map(x => x.id)).toEqual(ladderOptions(base(), content, 2, NOW).map(x => x.id));
  });
});

describe("tarefa concluída hoje não volta (docs/specs/tarefa-uma-vez-por-dia.md)", () => {
  it("o desafio escolhido, depois de feito, sai do próximo passo; a meta mostra ele como feito", () => {
    const s = base();
    const pick = of(1)[0];
    s.profile.reroll = { day: "2026-12-15", n: 0, pick: pick.id };
    expect(pickNextStep(s, content, NOW).step?.id).toBe(pick.id);
    s.completions.push({ id: "hoje", ts: NOW - 3600000, activityId: pick.id, note: "", safety: false, repeat: false });
    expect(pickNextStep(s, content, NOW).step?.id).not.toBe(pick.id); // "Mais uma tarefa" não repete a mesma
    const m = dayPlan(s, content, NOW)[0];
    expect(m.id).toBe(pick.id);
    expect(m.done).toBe(true);
  });

  it("nenhuma tarefa feita hoje aparece de novo como próximo passo", () => {
    const s = base();
    for (let i = 0; i < 6; i++) {
      const st = pickNextStep(s, content, NOW).step!;
      if (st.kind !== "activity") break;
      s.completions.push({ id: `h${i}`, ts: NOW - 60000, activityId: st.id, note: "", safety: false, repeat: false });
      expect(pickNextStep(s, content, NOW).step?.id).not.toBe(st.id);
    }
  });
});
