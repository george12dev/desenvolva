import { and, desc, eq, ilike, lt, or } from 'drizzle-orm';
import {
  countsAsLived,
  dayNumber,
  focusGoal,
  milestoneLabel,
  milestonesReached,
  nextStep,
  pendingHeadline,
  suggestions,
  type Experiment,
  type HistoryPage,
  type Milestone,
  type NewExperimentInput,
  type OutcomeInput,
  type OutcomeResponse,
  type ProgressResponse,
  type TodayResponse,
} from '@desenvolva/core';
import { EXPERIENCES, findExperience } from '@desenvolva/content';
import type { Db } from '../db/client';
import { experiments, goals, milestones, profiles } from '../db/schema';
import { AppError } from '../http/errors';
import { requireConsent } from './profile';
import { bumpUsage } from './usage';

type Row = typeof experiments.$inferSelect;

function toExperiment(r: Row): Experiment {
  return {
    id: r.id,
    source: r.source as Experiment['source'],
    experienceKey: r.experienceKey,
    title: r.title,
    pillar: r.pillar as Experiment['pillar'],
    level: r.level as Experiment['level'],
    prediction: r.prediction,
    protection: r.protection,
    status: r.status as Experiment['status'],
    happened: r.happened,
    different: r.different,
    takeaway: r.takeaway,
    plannedAt: r.plannedAt?.toISOString() ?? null,
    outcomeAt: r.outcomeAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
  };
}

const notFound = () => new AppError('not_found', 'Registro não encontrado.');

async function findOwn(db: Db, userId: string, id: string) {
  const [row] = await db
    .select()
    .from(experiments)
    .where(and(eq(experiments.id, id), eq(experiments.userId, userId)));
  return row;
}

export async function getExperiment(db: Db, userId: string, id: string) {
  const row = await findOwn(db, userId, id);
  if (!row) throw notFound();
  return toExperiment(row);
}

const titleOf = (k: string) => findExperience(k)?.title;

/** Grava os marcos que o histórico alcançou agora e devolve só os novos. */
async function awardMilestones(db: Db, userId: string, experimentId: string, now: Date) {
  const rows = await db
    .select({ experienceKey: experiments.experienceKey, status: experiments.status })
    .from(experiments)
    .where(eq(experiments.userId, userId));
  const keys = milestonesReached(
    rows.map((r) => ({ experienceKey: r.experienceKey, status: r.status as Experiment['status'] })),
  );
  if (keys.length === 0) return [];
  const added = await db
    .insert(milestones)
    .values(keys.map((milestoneKey) => ({ userId, milestoneKey, experimentId, achievedAt: now })))
    .onConflictDoNothing()
    .returning();
  return added.map(toMilestone);
}

function toMilestone(m: typeof milestones.$inferSelect): Milestone {
  return {
    key: m.milestoneKey,
    label: milestoneLabel(m.milestoneKey, titleOf),
    achievedAt: m.achievedAt.toISOString(),
  };
}

/**
 * Começa uma experiência (catálogo ou própria) ou registra algo já vivido (registro livre).
 * Repetir com o mesmo id devolve o mesmo registro, sem duplicar.
 */
export async function startExperiment(
  db: Db,
  userId: string,
  input: NewExperimentInput,
  now = new Date(),
): Promise<OutcomeResponse> {
  await requireConsent(db, userId);
  const base = { id: input.id, userId, createdAt: now, updatedAt: now };
  let values: typeof experiments.$inferInsert;
  if (input.source === 'catalogo') {
    const exp = findExperience(input.experienceKey);
    if (!exp) throw new AppError('validation', 'Experiência desconhecida.');
    values = {
      ...base,
      source: 'catalogo',
      experienceKey: exp.key,
      title: exp.title,
      pillar: exp.pillar,
      level: exp.level,
      prediction: input.prediction ?? null,
      protection: input.protection ?? null,
      status: 'planejada',
      plannedAt: now,
    };
  } else if (input.source === 'propria') {
    values = {
      ...base,
      source: 'propria',
      title: input.title,
      pillar: input.pillar ?? null,
      prediction: input.prediction ?? null,
      protection: input.protection ?? null,
      status: 'planejada',
      plannedAt: now,
    };
  } else {
    values = {
      ...base,
      source: 'registro-livre',
      title: input.title,
      pillar: input.pillar ?? null,
      status: input.status,
      happened: input.happened ?? null,
      takeaway: input.takeaway ?? null,
      outcomeAt: now,
    };
  }
  const inserted = await db.insert(experiments).values(values).onConflictDoNothing().returning();
  const row = inserted[0];
  if (!row) {
    // Já existia: só devolve se for da mesma pessoa.
    const own = await findOwn(db, userId, input.id);
    if (!own) throw notFound();
    return { experiment: toExperiment(own), milestones: [], next: null };
  }
  if (row.source === 'registro-livre') {
    await bumpUsage(db, 'como-foi', now);
    return {
      experiment: toExperiment(row),
      milestones: await awardMilestones(db, userId, row.id, now),
      next: null,
    };
  }
  await bumpUsage(db, 'experiencia-escolhida', now);
  return { experiment: toExperiment(row), milestones: [], next: null };
}

/** Conta como foi. "Não rolou" também é resposta e não apaga nada. */
export async function recordOutcome(
  db: Db,
  userId: string,
  id: string,
  input: OutcomeInput,
  timeZone: string,
  now = new Date(),
): Promise<OutcomeResponse> {
  await requireConsent(db, userId);
  const row = await findOwn(db, userId, id);
  if (!row) throw notFound();
  const firstAnswer = row.status === 'planejada';
  const [updated] = await db
    .update(experiments)
    .set({
      status: input.status,
      happened: input.happened ?? null,
      different: input.different ?? null,
      takeaway: input.takeaway ?? null,
      outcomeAt: row.outcomeAt ?? now,
      updatedAt: now,
    })
    .where(and(eq(experiments.id, id), eq(experiments.userId, userId)))
    .returning();
  if (firstAnswer) await bumpUsage(db, 'como-foi', now);
  const experiment = toExperiment(updated!);
  const won = await awardMilestones(db, userId, id, now);
  const current = row.experienceKey ? findExperience(row.experienceKey) : undefined;
  const next = current
    ? nextStep(EXPERIENCES, current, input.status, dayNumber(now, timeZone))
    : null;
  return { experiment, milestones: won, next };
}

export async function getToday(db: Db, userId: string, now = new Date()): Promise<TodayResponse> {
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  const timeZone = profile?.timeZone ?? 'America/Sao_Paulo';
  const goalRows = await db
    .select({ key: goals.goalKey })
    .from(goals)
    .where(eq(goals.userId, userId));
  const rows = await db
    .select()
    .from(experiments)
    .where(eq(experiments.userId, userId))
    .orderBy(desc(experiments.createdAt));
  const goalKeys = goalRows.map((g) => g.key);
  const day = dayNumber(now, timeZone);
  const pendingRow = rows.find((r) => r.status === 'planejada');
  const history = rows.map((r) => ({
    experienceKey: r.experienceKey,
    status: r.status as Experiment['status'],
    at: r.outcomeAt ?? r.createdAt,
  }));
  return {
    pending: pendingRow ? toExperiment(pendingRow) : null,
    pendingHeadline: pendingRow
      ? pendingHeadline(
          pendingRow.title,
          pendingRow.plannedAt ?? pendingRow.createdAt,
          now,
          timeZone,
        )
      : null,
    focusGoal: focusGoal(goalKeys, day),
    suggestions: suggestions({ catalog: EXPERIENCES, goals: goalKeys, history, day }),
    livedCount: history.filter((h) => countsAsLived(h.status)).length,
  };
}

export async function timeZoneOf(db: Db, userId: string) {
  const [p] = await db
    .select({ tz: profiles.timeZone })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  return p?.tz ?? 'America/Sao_Paulo';
}

const PAGE = 20;
const escapeLike = (t: string) => t.replace(/[\\%_]/g, (m) => `\\${m}`);

/** Histórico, mais recente primeiro, 20 por página, com busca opcional nos textos. */
export async function listExperiments(
  db: Db,
  userId: string,
  opts: { before?: string; search?: string },
): Promise<HistoryPage> {
  const conds = [eq(experiments.userId, userId)];
  if (opts.before) {
    const d = new Date(opts.before);
    if (Number.isNaN(d.getTime())) throw new AppError('validation', 'Página inválida.');
    conds.push(lt(experiments.createdAt, d));
  }
  const q = opts.search?.trim().slice(0, 100);
  if (q) {
    const p = `%${escapeLike(q)}%`;
    conds.push(
      or(
        ilike(experiments.title, p),
        ilike(experiments.happened, p),
        ilike(experiments.different, p),
        ilike(experiments.takeaway, p),
        ilike(experiments.prediction, p),
        ilike(experiments.protection, p),
      )!,
    );
  }
  const rows = await db
    .select()
    .from(experiments)
    .where(and(...conds))
    .orderBy(desc(experiments.createdAt))
    .limit(PAGE + 1);
  const page = rows.slice(0, PAGE);
  return {
    items: page.map(toExperiment),
    nextCursor: rows.length > PAGE ? page[page.length - 1]!.createdAt.toISOString() : null,
  };
}

export async function deleteExperiment(db: Db, userId: string, id: string) {
  const gone = await db
    .delete(experiments)
    .where(and(eq(experiments.id, id), eq(experiments.userId, userId)))
    .returning({ id: experiments.id });
  if (gone.length === 0) throw notFound();
}

/** Tela Você: o que já viveu por pilar, marcos e últimos aprendizados. Tudo calculado na hora. */
export async function getProgress(db: Db, userId: string): Promise<ProgressResponse> {
  const rows = await db
    .select({
      id: experiments.id,
      title: experiments.title,
      pillar: experiments.pillar,
      status: experiments.status,
      takeaway: experiments.takeaway,
      outcomeAt: experiments.outcomeAt,
    })
    .from(experiments)
    .where(eq(experiments.userId, userId));
  const lived = rows.filter((r) => countsAsLived(r.status as Experiment['status']));
  const byPillar = { liberdade: 0, confianca: 0, relacao: 0 };
  for (const r of lived)
    if (r.pillar && r.pillar in byPillar) byPillar[r.pillar as keyof typeof byPillar]++;
  const ms = await db
    .select()
    .from(milestones)
    .where(eq(milestones.userId, userId))
    .orderBy(desc(milestones.achievedAt));
  const takeaways = rows
    .filter((r) => r.takeaway && r.outcomeAt)
    .sort((a, b) => b.outcomeAt!.getTime() - a.outcomeAt!.getTime())
    .slice(0, 5)
    .map((r) => ({ id: r.id, title: r.title, text: r.takeaway! }));
  return { livedCount: lived.length, byPillar, milestones: ms.map(toMilestone), takeaways };
}
