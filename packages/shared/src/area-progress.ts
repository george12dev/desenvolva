/* O que treinar agora, por área (spec docs/specs/o-que-treinar.md).
   Usa a lista única de 7 áreas que George escolheu para o app inteiro (APP_AREAS).
   Mostra o total de práticas de cada área (só cresce) e sugere a área escolhida que menos apareceu
   nas últimas 2 semanas, com uma tarefa dela. Determinístico, sem sorteio, sem cobrança. */
import { byId, DAY, dayKey } from "./rules";
import { activityStyle } from "./next-step";
import type { AreaId } from "./rpg";
import type { Activity, Content, PriorityId, UserState } from "./types";

export type AppAreaId = "atencao" | "plena" | "pensamentos" | "conversa" | "estima" | "corpo" | "valores";

/** A lista única de áreas do app. `styles`: estilos de prática que cada área junta; `priorities`: opções de "Áreas em destaque" que contam como escolher a área. */
export const APP_AREAS: { id: AppAreaId; name: string; color: string; styles: AreaId[]; priorities: PriorityId[] }[] = [
  { id: "atencao", name: "Atenção", color: "#7aa2f7", styles: ["atencao"], priorities: ["atencao"] },
  { id: "plena", name: "Atenção plena", color: "#a08ce6", styles: ["mindful"], priorities: ["mindful"] },
  { id: "pensamentos", name: "Pensamentos e experimentos", color: "#d9b56a", styles: ["experimento"], priorities: ["confianca"] },
  { id: "conversa", name: "Conversa e coragem", color: "#f0a36b", styles: ["conversa", "esponta", "comunica"], priorities: ["coragem", "comunica"] },
  { id: "estima", name: "Autoestima e autocompaixão", color: "#e0a3b8", styles: ["estima", "autocomp"], priorities: ["estima", "autocomp"] },
  { id: "corpo", name: "Corpo e sono", color: "#8fc7e8", styles: ["corpo"], priorities: ["corpo"] },
  { id: "valores", name: "Valores e estoicismo", color: "#9ccf8a", styles: ["estoico", "valores"], priorities: ["valores", "autonomia"] }
];
const OF_STYLE = Object.fromEntries(APP_AREAS.flatMap(a => a.styles.map(st => [st, a.id]))) as Record<AreaId, AppAreaId>;
/** Área do app de um estilo de prática. */
export const appAreaOf = (style: AreaId): AppAreaId => OF_STYLE[style];

export const AREA_RECENT_DAYS = 14;

export interface AreaRow { id: AppAreaId; short: string; color: string; total: number; recent: number; chosen: boolean }
export interface AreaPick { area: AreaRow; reason: string; activity: Activity | null }

function hash(str: string) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

/** As 7 áreas, escolhidas primeiro, com o total de práticas e quantas nas últimas 2 semanas (só registros, nunca sentimentos). */
export function areaProgress(s: UserState, content: Content, now = Date.now()): AreaRow[] {
  const since = now - AREA_RECENT_DAYS * DAY;
  const act = byId(content.activities);
  const rows: AreaRow[] = APP_AREAS.map(a => ({ id: a.id, short: a.name, color: a.color, total: 0, recent: 0, chosen: a.priorities.some(p => s.profile.priorities.includes(p)) }));
  const row = Object.fromEntries(rows.map(r => [r.id, r])) as Record<AppAreaId, AreaRow>;
  const add = (id: AppAreaId, ts: number) => { row[id].total++; if (ts >= since) row[id].recent++; };
  for (const c of s.completions) { const a = act[c.activityId]; if (a) add(appAreaOf(activityStyle(a.id, a.module)), c.ts); }
  for (const m of s.mindfulness) add("plena", m.ts);
  for (const e of s.experiments) if (e.status === "concluido") add("pensamentos", e.doneTs ?? e.ts);
  for (const t of s.rpg?.thoughts ?? []) add("pensamentos", t.ts);
  for (const j of s.journal) add("estima", j.ts);
  for (const i of s.inventory) add("estima", i.ts);
  const stoic = new Set(content.stoic.map(x => x.id));
  for (const [id, ts] of Object.entries(s.reads)) if (stoic.has(id)) add("valores", ts);
  return [...rows.filter(r => r.chosen), ...rows.filter(r => !r.chosen)];
}

/** Uma tarefa da área (diária; se não houver, semanal): dentro da dificuldade escolhida, sem repetir uma dos últimos 2 dias; nunca feita primeiro, depois a mais antiga. */
export function areaActivity(s: UserState, content: Content, id: AppAreaId, now = Date.now()): Activity | null {
  const max = Math.min(3, Math.max(1, Math.round(s.profile.difficulty || 1)));
  const busy = new Set(s.quests.filter(q => q.status === "active").map(q => q.activityId));
  const last = (a: Activity) => s.completions.filter(c => c.activityId === a.id).reduce((m, c) => Math.max(m, c.ts), 0);
  const day = dayKey(now, s.profile.timezone);
  const fits = content.activities.filter(a => a.diff <= max && !busy.has(a.id) && appAreaOf(activityStyle(a.id, a.module)) === id);
  const daily = fits.filter(a => a.period === "diaria");
  const pool = daily.length ? daily : fits; // sem diária leve (ex.: experimentos), vale uma semanal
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
