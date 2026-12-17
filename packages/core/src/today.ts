import type { ExperimentStatus, Level } from './experiment';
import type { Pillar } from './pillars';

/** O mínimo do catálogo que as regras precisam saber. */
export interface CatalogItem {
  key: string;
  pillar: Pillar;
  level: Level;
  goals: readonly string[];
}

/** O mínimo de cada registro da pessoa que as regras precisam saber. */
export interface HistoryItem {
  experienceKey: string | null;
  status: ExperimentStatus;
  at: Date;
}

const DAY = 86_400_000;

/** Data local (AAAA-MM-DD) no fuso da pessoa. */
export function localDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Número do dia (dias desde 1970) no fuso da pessoa. Muda à meia-noite local. */
export function dayNumber(now: Date, timeZone: string): number {
  return Math.floor(Date.parse(`${localDate(now, timeZone)}T00:00:00Z`) / DAY);
}

/** Objetivo em foco hoje: alterna entre todos os escolhidos, um por dia. */
export function focusGoal(goals: readonly string[], day: number): string | null {
  if (goals.length === 0) return null;
  const sorted = [...goals].sort();
  return sorted[day % sorted.length] ?? null;
}

/** Hash pequeno e estável, para variar a ordem por dia sem sorteio. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Sugestões do dia, da melhor para a pior. A primeira aparece no Hoje; "Escolher outra" anda na lista.
 * Prioriza: objetivo em foco, depois outros objetivos; o que não foi vivido nos últimos 7 dias;
 * e, para quem viveu menos de 3 experiências, as leves.
 */
export function suggestions(input: {
  catalog: readonly CatalogItem[];
  goals: readonly string[];
  history: readonly HistoryItem[];
  day: number;
  limit?: number;
}): string[] {
  const { catalog, goals, history, day, limit = 5 } = input;
  const focus = focusGoal(goals, day);
  const pending = new Set(
    history.filter((h) => h.status === 'planejada').map((h) => h.experienceKey),
  );
  const lived = history.filter((h) => h.status === 'fiz' || h.status === 'fiz-parte');
  const beginner = lived.length < 3;
  const recentCut = day * DAY - 7 * DAY;
  const recent = new Set(
    lived.filter((h) => h.at.getTime() >= recentCut).map((h) => h.experienceKey),
  );

  const score = (item: CatalogItem) => {
    let s = 0;
    if (focus && !item.goals.includes(focus))
      s += item.goals.some((g) => goals.includes(g)) ? 10 : 20;
    if (recent.has(item.key)) s += 5;
    if (beginner && item.level !== 'leve') s += item.level === 'medio' ? 2 : 4;
    return s;
  };

  return catalog
    .filter((item) => !pending.has(item.key))
    .map((item) => ({ key: item.key, s: score(item), tie: hash(`${item.key}:${day}`) }))
    .sort((a, b) => a.s - b.s || a.tie - b.tie)
    .slice(0, limit)
    .map((x) => x.key);
}

const NEXT_LEVEL: Record<Level, Level> = { leve: 'medio', medio: 'ousado', ousado: 'ousado' };

/**
 * Próximo passo depois de contar como foi: um pouco mais ousado se fez, do mesmo tamanho se fez
 * uma parte, mais leve se não rolou. Sempre no mesmo pilar e diferente da atual.
 */
export function nextStep(
  catalog: readonly CatalogItem[],
  current: { key: string; pillar: Pillar; level: Level },
  status: ExperimentStatus,
  seed: number,
): string | null {
  const level: Level =
    status === 'fiz'
      ? NEXT_LEVEL[current.level]
      : status === 'nao-rolou'
        ? current.level === 'ousado'
          ? 'medio'
          : 'leve'
        : current.level;
  const options = catalog.filter(
    (c) => c.pillar === current.pillar && c.key !== current.key && c.level === level,
  );
  const pool = options.length
    ? options
    : catalog.filter((c) => c.pillar === current.pillar && c.key !== current.key);
  if (pool.length === 0) return null;
  return [...pool].sort((a, b) => hash(`${a.key}:${seed}`) - hash(`${b.key}:${seed}`))[0]!.key;
}

/** Frase do topo do Hoje para algo combinado e ainda sem resposta. */
export function pendingHeadline(title: string, plannedAt: Date, now: Date, timeZone: string) {
  const diff = dayNumber(now, timeZone) - dayNumber(plannedAt, timeZone);
  const lower = title.charAt(0).toLowerCase() + title.slice(1);
  if (diff <= 0) return `Combinado para hoje: ${lower}.`;
  if (diff === 1) return `Ontem você ia ${lower}.`;
  return `Você ia ${lower}.`;
}
