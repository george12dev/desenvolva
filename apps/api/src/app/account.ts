import { asc, eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { experiments, goals, milestones, profiles } from '../db/schema';

/** Tudo o que o app guarda da pessoa, num JSON legível. */
export async function exportData(db: Db, userId: string, now = new Date()) {
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  const [g, e, m] = await Promise.all([
    db.select().from(goals).where(eq(goals.userId, userId)),
    db
      .select()
      .from(experiments)
      .where(eq(experiments.userId, userId))
      .orderBy(asc(experiments.createdAt)),
    db.select().from(milestones).where(eq(milestones.userId, userId)),
  ]);
  const strip = <T extends { userId: string }>(row: T) => {
    const copy: Partial<T> = { ...row };
    delete copy.userId;
    return copy;
  };
  return {
    app: 'Desenvolva',
    exportedAt: now.toISOString(),
    profile: profile ? strip(profile) : null,
    goals: g.map(strip),
    experiments: e.map(strip),
    milestones: m.map(strip),
  };
}

/** Apaga tudo da pessoa no banco (os registros caem junto, em cascata). */
export async function deleteAccountData(db: Db, userId: string) {
  await db.delete(profiles).where(eq(profiles.userId, userId));
}
