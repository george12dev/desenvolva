import { and, eq, inArray, notInArray } from 'drizzle-orm';
import { CONSENT_VERSION, type MeResponse } from '@desenvolva/core';
import { findGoal } from '@desenvolva/content';
import type { Db } from '../db/client';
import { goals, profiles } from '../db/schema';
import { AppError } from '../http/errors';
import { bumpUsage } from './usage';

export async function getMe(db: Db, userId: string): Promise<MeResponse> {
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
  const rows = profile
    ? await db.select({ key: goals.goalKey }).from(goals).where(eq(goals.userId, userId))
    : [];
  return {
    profile: profile
      ? {
          consentVersion: profile.consentVersion,
          consentAt: profile.consentAt.toISOString(),
          onboardedAt: profile.onboardedAt?.toISOString() ?? null,
          timeZone: profile.timeZone,
        }
      : null,
    goals: rows.map((r) => r.key).sort(),
    needsConsent: !profile || profile.consentVersion < CONSENT_VERSION,
  };
}

export async function acceptConsent(db: Db, userId: string, version: number, now = new Date()) {
  if (version !== CONSENT_VERSION) {
    throw new AppError('validation', 'Versão do aceite desatualizada. Recarregue a página.');
  }
  await db
    .insert(profiles)
    .values({ userId, consentVersion: version, consentAt: now })
    .onConflictDoUpdate({
      target: profiles.userId,
      set: { consentVersion: version, consentAt: now },
    });
  return getMe(db, userId);
}

/** Garante que a pessoa aceitou a versão atual antes de gravar qualquer coisa. */
export async function requireConsent(db: Db, userId: string) {
  const [p] = await db
    .select({ v: profiles.consentVersion })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  if (!p || p.v < CONSENT_VERSION) {
    throw new AppError('consent_required', 'É preciso aceitar os termos antes de continuar.');
  }
}

export async function setGoals(db: Db, userId: string, keys: string[]) {
  const unique = [...new Set(keys)];
  if (unique.some((k) => !findGoal(k))) throw new AppError('validation', 'Objetivo desconhecido.');
  await requireConsent(db, userId);
  await db.transaction(async (tx) => {
    await tx.delete(goals).where(and(eq(goals.userId, userId), notInArray(goals.goalKey, unique)));
    const existing = await tx
      .select({ key: goals.goalKey })
      .from(goals)
      .where(and(eq(goals.userId, userId), inArray(goals.goalKey, unique)));
    const have = new Set(existing.map((e) => e.key));
    const add = unique.filter((k) => !have.has(k));
    if (add.length) await tx.insert(goals).values(add.map((goalKey) => ({ userId, goalKey })));
  });
  return getMe(db, userId);
}

export async function completeOnboarding(db: Db, userId: string, now = new Date()) {
  await requireConsent(db, userId);
  const me = await getMe(db, userId);
  if (me.goals.length === 0) throw new AppError('validation', 'Escolha pelo menos um objetivo.');
  const first = !me.profile?.onboardedAt;
  await db.update(profiles).set({ onboardedAt: now }).where(eq(profiles.userId, userId));
  if (first) await bumpUsage(db, 'onboarding-fim', now);
  return getMe(db, userId);
}
