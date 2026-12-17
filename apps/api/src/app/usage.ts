import { sql } from 'drizzle-orm';
import { localDate, type UsageEvent } from '@desenvolva/core';
import type { Db } from '../db/client';
import { usageCounts } from '../db/schema';

/** Soma 1 no contador anônimo do dia (sem id de pessoa). */
export async function bumpUsage(db: Db, event: UsageEvent, now = new Date()) {
  await db
    .insert(usageCounts)
    .values({ day: localDate(now, 'America/Sao_Paulo'), event, count: 1 })
    .onConflictDoUpdate({
      target: [usageCounts.day, usageCounts.event],
      set: { count: sql`${usageCounts.count} + 1` },
    });
}
