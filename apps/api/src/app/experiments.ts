import { and, desc, eq } from 'drizzle-orm';
import {
  countsAsLived,
  dayNumber,
  focusGoal,
  nextStep,
  pendingHeadline,
  suggestions,
  type Experiment,
  type NewExperimentInput,
  type OutcomeInput,
  type OutcomeResponse,
  type TodayResponse,
} from '@desenvolva/core';
import { EXPERIENCES, findExperience } from '@desenvolva/content';
import type { Db } from '../db/client';
import { experiments, goals, profiles } from '../db/schema';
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

/** Começa uma experiência. Repetir com o mesmo id devolve a mesma, sem duplicar. */
export async function startExperiment(
  db: Db,
  userId: string,
  input: NewExperimentInput,
  now = new Date(),
): Promise<Experiment> {
  await requireConsent(db, userId);
  const base = {
    id: input.id,
    userId,
    prediction: input.prediction ?? null,
    protection: input.protection ?? null,
  };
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
    };
  } else {
    values = { ...base, source: 'propria', title: input.title, pillar: input.pillar ?? null };
  }
  const inserted = await db
    .insert(experiments)
    .values({ ...values, status: 'planejada', plannedAt: now, createdAt: now, updatedAt: now })
    .onConflictDoNothing()
    .returning();
  if (inserted[0]) {
    await bumpUsage(db, 'experiencia-escolhida', now);
    return toExperiment(inserted[0]);
  }
  // Já existia: só devolve se for da mesma pessoa.
  const own = await findOwn(db, userId, input.id);
  if (!own) throw notFound();
  return toExperiment(own);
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
  const current = row.experienceKey ? findExperience(row.experienceKey) : undefined;
  const next = current
    ? nextStep(EXPERIENCES, current, input.status, dayNumber(now, timeZone))
    : null;
  return { experiment, next };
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
