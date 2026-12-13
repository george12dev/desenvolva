/* O que treinar agora, por área (spec docs/specs/o-que-treinar.md).
   Mostra o total de práticas de cada área (só cresce) e sugere a área escolhida que menos apareceu
   nas últimas 2 semanas, com uma tarefa dela. Determinístico, sem sorteio, sem cobrança. */
import { byId, DAY, dayKey } from "./rules";
import { FOCUS_AREAS } from "./rpg";
import { MODULE_AREA } from "./seed-areas";
import type { Activity, Content, PriorityId, UserState } from "./types";

export const AREA_RECENT_DAYS = 14;

export interface AreaRow { id: PriorityId; short: string; color: string; total: number; recent: number; chosen: boolean }
export interface AreaPick { area: AreaRow; reason: string; activity: Activity | null }

function hash(str: string) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

/** As 10 áreas (6 habilidades + 4 novas), escolhidas primeiro, com total e quantas nas últimas 2 semanas. */
export function areaProgress(s: UserState, content: Content, now = Date.now()): AreaRow[] {
  const since = now - AREA_RECENT_DAYS * DAY;
  const act = byId(content.activities);
  const opts = [...content.skills.map(k => ({ id: k.id as PriorityId, short: k.short, color: k.color })), ...FOCUS_AREAS];
  const rows: AreaRow[] = opts.map(o => ({ ...o, total: 0, recent: 0, chosen: s.profile.priorities.includes(o.id) }));
  const row = Object.fromEntries(rows.map(r => [r.id, r]));
  const add = (id: string, ts: number) => { const r = row[id]; if (r) { r.total++; if (ts >= since) r.recent++; } };
  for (const t of s.xp) for (const k of new Set(t.skills)) add(k, t.ts);
  for (const c of s.completions) { const a = act[c.activityId]; const area = a && MODULE_AREA[a.module]; if (area) add(area, c.ts); }
  return [...rows.filter(r => r.chosen), ...rows.filter(r => !r.chosen)];
}

/** Tarefas diárias de uma área. Área nova: as do módulo; habilidade: as que treinam a habilidade (principal primeiro). */
function areaActivities(id: PriorityId, content: Content): Activity[] {
  const daily = content.activities.filter(a => a.period === "diaria");
  const focus = daily.filter(a => MODULE_AREA[a.module] === id);
  if (focus.length) return focus;
  return daily.filter(a => (a.skills as string[]).includes(id)).sort((a, b) => Number(b.skills[0] === id) - Number(a.skills[0] === id));
}

/** Uma tarefa da área: dentro da dificuldade escolhida, sem repetir uma dos últimos 2 dias; nunca feita primeiro, depois a mais antiga. */
export function areaActivity(s: UserState, content: Content, id: PriorityId, now = Date.now()): Activity | null {
  const max = Math.min(3, Math.max(1, Math.round(s.profile.difficulty || 1)));
  const busy = new Set(s.quests.filter(q => q.status === "active").map(q => q.activityId));
  const last = (a: Activity) => s.completions.filter(c => c.activityId === a.id).reduce((m, c) => Math.max(m, c.ts), 0);
  const day = dayKey(now, s.profile.timezone);
  const pool = areaActivities(id, content).filter(a => a.diff <= max && !busy.has(a.id));
  const fresh = pool.filter(a => now - last(a) >= 2 * DAY);
  const list = (fresh.length ? fresh : pool).map(a => ({ a, l: last(a) }));
  list.sort((x, y) => x.l - y.l || hash(day + x.a.id) - hash(day + y.a.id));
  return list[0]?.a ?? null;
}

/** A área para treinar agora: entre as escolhidas (ou todas, se nenhuma), a que menos apareceu em 2 semanas. */
export function areaToTrain(s: UserState, content: Content, now = Date.now()): AreaPick | null {
  const rows = areaProgress(s, content, now);
  const chosen = rows.filter(r => r.chosen);
  const pool = (chosen.length ? chosen : rows).filter(r => areaActivity(s, content, r.id, now));
  const area = [...pool].sort((a, b) => a.recent - b.recent || a.total - b.total)[0];
  if (!area) return null;
  const reason = chosen.length
    ? area.total === 0 ? "Uma das áreas que você escolheu e ainda não começou." : "Das áreas que você escolheu, é a que menos apareceu nas últimas 2 semanas."
    : area.total === 0 ? "Uma área que você ainda não começou." : "É a área que menos apareceu nas últimas 2 semanas.";
  return { area, reason, activity: areaActivity(s, content, area.id, now) };
}
