import { sql } from 'drizzle-orm';
import {
  check,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: 'date' });

/** Uma linha por pessoa que aceitou os termos. user_id = id do login (Supabase). */
export const profiles = pgTable('profiles', {
  userId: uuid('user_id').primaryKey(),
  consentVersion: integer('consent_version').notNull(),
  consentAt: ts('consent_at').notNull(),
  onboardedAt: ts('onboarded_at'),
  timeZone: text('time_zone').notNull().default('America/Sao_Paulo'),
  createdAt: ts('created_at').notNull().defaultNow(),
});

/** Objetivos escolhidos. Sem limite de quantidade. */
export const goals = pgTable(
  'goals',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.userId, { onDelete: 'cascade' }),
    goalKey: text('goal_key').notNull(),
    createdAt: ts('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.goalKey] })],
);

/** Cada experiência planejada ou vivida. O id vem do aparelho (evita duplicar no reenvio). */
export const experiments = pgTable(
  'experiments',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.userId, { onDelete: 'cascade' }),
    source: text('source').notNull(),
    experienceKey: text('experience_key'),
    title: text('title').notNull(),
    pillar: text('pillar'),
    level: text('level'),
    prediction: text('prediction'),
    protection: text('protection'),
    status: text('status').notNull().default('planejada'),
    happened: text('happened'),
    different: text('different'),
    takeaway: text('takeaway'),
    plannedAt: ts('planned_at'),
    outcomeAt: ts('outcome_at'),
    createdAt: ts('created_at').notNull().defaultNow(),
    updatedAt: ts('updated_at').notNull().defaultNow(),
  },
  (t) => [
    index('experiments_user_created_idx').on(t.userId, t.createdAt.desc()),
    check('experiments_source_chk', sql`${t.source} in ('catalogo','propria','registro-livre')`),
    check(
      'experiments_status_chk',
      sql`${t.status} in ('planejada','fiz','fiz-parte','nao-rolou')`,
    ),
    check(
      'experiments_pillar_chk',
      sql`${t.pillar} is null or ${t.pillar} in ('liberdade','confianca','relacao')`,
    ),
    check(
      'experiments_level_chk',
      sql`${t.level} is null or ${t.level} in ('leve','medio','ousado')`,
    ),
    check('experiments_title_len_chk', sql`char_length(${t.title}) between 1 and 120`),
  ],
);

/** Marcos já conquistados, para avisar uma vez só. */
export const milestones = pgTable(
  'milestones',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.userId, { onDelete: 'cascade' }),
    milestoneKey: text('milestone_key').notNull(),
    experimentId: uuid('experiment_id').references(() => experiments.id, { onDelete: 'set null' }),
    achievedAt: ts('achieved_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.milestoneKey] })],
);

/** Métricas anônimas: só contadores por dia, sem id de pessoa. */
export const usageCounts = pgTable(
  'usage_counts',
  {
    day: date('day').notNull(),
    event: text('event').notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.day, t.event] })],
);
