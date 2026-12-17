/* Regras do jogo, puras e compartilhadas.
   Princípios: o XP só soma; nada é retirado por pausas; níveis pedem experiências,
   nunca estados emocionais; streaks não existem. */
import type { Achievement, Activity, Content, CountKey, Level, SkillId, UserState, XpType } from "./types";
import { MODULE_AREA } from "./seed-areas";

export const DAY = 864e5;
export const SKILL_STEP = 120;
export const SKILL_IDS: SkillId[] = ["atencao", "mindful", "estima", "confianca", "coragem", "autonomia"];

/** Chave AAAA-MM-DD no fuso do usuário. */
export function dayKey(ts: number, timeZone = "America/Sao_Paulo"): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 10);
  }
}

/** Limites diários de XP por origem, para evitar repetição sem sentido. */
export const DAILY_CAPS: Record<string, { type: XpType; max: number }> = {
  journal: { type: "reflexao", max: 3 },
  inv: { type: "reflexao", max: 1 },
  thought: { type: "reflexao", max: 3 }
};

export function xpAmount(state: Pick<UserState, "profile">, type: XpType, content: Pick<Content, "xpTypes">): number {
  const v = state.profile.xpConfig?.[type];
  return Math.max(0, Math.round(Number.isFinite(v) ? v : content.xpTypes[type].xp));
}

export function countToday(state: Pick<UserState, "xp" | "profile">, type: XpType, src: string, now = Date.now()): number {
  const today = dayKey(now, state.profile.timezone);
  return state.xp.filter(t => t.type === type && t.src === src && dayKey(t.ts, state.profile.timezone) === today).length;
}

export function capReached(state: Pick<UserState, "xp" | "profile">, src: string, now = Date.now()): boolean {
  const cap = DAILY_CAPS[src];
  return !!cap && countToday(state, cap.type, src, now) >= cap.max;
}

/** A tarefa já foi concluída hoje? Concluir de novo no mesmo dia vale, mas não dá XP outra vez. */
export function activityDoneToday(s: Pick<UserState, "completions" | "profile">, id: string, now = Date.now()): boolean {
  const tz = s.profile.timezone, today = dayKey(now, tz);
  return s.completions.some(c => c.activityId === id && dayKey(c.ts, tz) === today);
}

export const xpTotal = (s: Pick<UserState, "xp">) => s.xp.reduce((a, t) => a + t.amount, 0);

export function skillPoints(s: Pick<UserState, "xp">): Record<SkillId, number> {
  const p = Object.fromEntries(SKILL_IDS.map(id => [id, 0])) as Record<SkillId, number>;
  for (const t of s.xp) for (const k of t.skills) if (k in p) p[k] += (t.amount / Math.max(1, t.skills.length)) * 1.5;
  for (const k of SKILL_IDS) p[k] = Math.round(p[k]);
  return p;
}
export const skillLevel = (pts: number) => ({ lv: Math.floor(pts / SKILL_STEP) + 1, pct: ((pts % SKILL_STEP) / SKILL_STEP) * 100 });

export function counts(s: UserState): Record<CountKey, number> {
  const done = s.experiments.filter(e => e.status === "concluido");
  return {
    experiments: done.length,
    mindfulness: s.mindfulness.length,
    learnings: s.completions.filter(c => c.note).length + done.filter(e => e.learning).length,
    areas: Object.values(skillPoints(s)).filter(v => v > 0).length,
    inventory: s.inventory.length,
    reads: Object.keys(s.reads).length,
    xp: xpTotal(s)
  };
}

/** Nível atual: maior nível com XP e condições atendidas. Nunca regride (maxLevel). */
export function levelInfo(s: UserState, levels: Level[]) {
  const c = counts(s);
  let n = 1;
  for (const L of levels) if (c.xp >= L.xp && L.conds.every(k => c[k.k] >= k.min)) n = L.n;
  n = Math.max(n, s.profile.maxLevel || 1);
  const cur = levels[n - 1];
  const next = levels[n] ?? null;
  let pct = 100;
  if (next) {
    const parts = [Math.min(1, (c.xp - cur.xp) / (next.xp - cur.xp)), ...next.conds.map(k => Math.min(1, c[k.k] / k.min))];
    pct = Math.max(0, (parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
  }
  const missing = next
    ? [c.xp < next.xp ? `${next.xp - c.xp} XP` : null, ...next.conds.filter(k => c[k.k] < k.min).map(k => k.label.toLowerCase())].filter(Boolean) as string[]
    : [];
  return { n, cur, next, pct, c, missing };
}

export function regionsOpen(s: UserState, content: Content): Record<string, boolean> {
  const act = byId(content.activities);
  const lessons = byId(content.lessons);
  const o: Record<string, boolean> = {
    floresta: true,
    vale:
      s.completions.some(c => act[c.activityId]?.module === "A") ||
      Object.keys(s.reads).some(k => lessons[k]?.module === "A") ||
      s.mindfulness.some(m => m.practiceId === "m3" || m.practiceId === "m5"),
    montanhas: s.experiments.length > 0 || s.completions.some(c => act[c.activityId]?.challenge),
    jardim: s.inventory.length > 0 || s.journal.length > 0,
    templo: Object.keys(s.reads).some(k => content.stoic.some(x => x.id === k))
  };
  o.horizonte = ["vale", "montanhas", "jardim", "templo"].every(k => o[k]) && levelInfo(s, content.levels).n >= 3;
  return o;
}

/** Conquistas que o estado já merece (inclui as já desbloqueadas). */
export function earnedAchievements(s: UserState, content: Content): string[] {
  const c = counts(s);
  const act = byId(content.activities);
  const stoicIds = new Set(content.stoic.map(x => x.id));
  const rules: Record<string, boolean> = {
    first: s.completions.length + s.mindfulness.length + s.experiments.length > 0,
    lab1: c.experiments >= 1,
    lab5: c.experiments >= 5,
    mind5: c.mindfulness >= 5,
    mind15: c.mindfulness >= 15,
    inv5: c.inventory >= 5,
    stoic3: Object.keys(s.reads).filter(k => stoicIds.has(k)).length >= 3,
    areas6: c.areas >= 6,
    safety3: s.completions.filter(x => x.safety).length + s.experiments.filter(e => e.safetyDropped).length >= 3,
    journal5: s.journal.length >= 5,
    learn10: c.learnings >= 10,
    brave: s.completions.some(x => act[x.activityId]?.diff === 3)
  };
  return Object.entries(rules).filter(([, v]) => v).map(([k]) => k);
}

/** "Recomeço": a nova atividade chega 7+ dias depois da anterior. */
export function isReturn(s: Pick<UserState, "xp">, now = Date.now()): boolean {
  const last = s.xp.reduce((m, t) => Math.max(m, t.ts), 0);
  return !!last && now - last >= 7 * DAY;
}

export function newAchievements(before: Record<string, number>, earned: string[], all: Achievement[]): Achievement[] {
  return earned.filter(id => !before[id]).map(id => all.find(a => a.id === id)).filter(Boolean) as Achievement[];
}

/* ---------- recomendações ---------- */
function hash(str: string) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

/** Sugestões do dia: prioridades, área menos praticada, preferidas e dificuldade escolhida. */
export function recommend(s: UserState, content: Content, period: "diaria" | "semanal", n: number, now = Date.now()): Activity[] {
  const day = dayKey(now, s.profile.timezone);
  const reroll = s.profile.reroll?.day === day ? s.profile.reroll.n : 0;
  const r = rng(hash(day + period + reroll));
  const recent = s.xp.filter(t => t.ts > now - 14 * DAY);
  const per = Object.fromEntries(SKILL_IDS.map(id => [id, 0])) as Record<SkillId, number>;
  for (const t of recent) for (const k of t.skills) if (k in per) per[k]++;
  const least = (Object.entries(per).sort((a, b) => a[1] - b[1])[0]?.[0] ?? "atencao") as SkillId;
  const busy = new Set(s.quests.map(q => q.activityId));
  return content.activities
    .filter(a => a.period === period && !busy.has(a.id))
    .map(a => {
      const lastDone = s.completions.filter(c => c.activityId === a.id).reduce((m, c) => Math.max(m, c.ts), 0);
      let sc = 1 + a.skills.filter(k => s.profile.priorities.includes(k)).length * 1.6;
      const area = MODULE_AREA[a.module];
      if (area && s.profile.priorities.includes(area)) sc += 2.5; // área escolhida: mais forte que uma habilidade
      if (a.skills.includes(least)) sc += 1.2;
      if (s.profile.favorites.includes(a.id)) sc += 1.5;
      if (s.completions.some(c => c.activityId === a.id && c.repeat)) sc += 0.8;
      if (lastDone > now - 3 * DAY) sc -= 2;
      sc -= Math.abs(a.diff - s.profile.difficulty) * 0.9;
      return { a, sc: sc + r() * 1.6 };
    })
    .sort((x, y) => y.sc - x.sc)
    .slice(0, n)
    .map(x => x.a);
}

export function byId<T extends { id: string }>(arr: T[]): Record<string, T> {
  return Object.fromEntries(arr.map(x => [x.id, x]));
}
