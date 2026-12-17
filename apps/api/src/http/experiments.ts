import { Hono } from 'hono';
import { z } from 'zod';
import { newExperimentInputSchema, outcomeInputSchema } from '@desenvolva/core';
import {
  getExperiment,
  getToday,
  recordOutcome,
  startExperiment,
  timeZoneOf,
} from '../app/experiments';
import { AppError } from './errors';
import type { AppEnv } from './types';
import { jsonBody } from './validate';

const idOf = (raw: string) => {
  const r = z.uuid().safeParse(raw);
  if (!r.success) throw new AppError('not_found', 'Registro não encontrado.');
  return r.data;
};

export const todayRoutes = new Hono<AppEnv>().get('/', async (c) =>
  c.json(await getToday(c.var.deps.db, c.var.userId)),
);

export const experimentRoutes = new Hono<AppEnv>()
  .post('/', jsonBody(newExperimentInputSchema), async (c) =>
    c.json(await startExperiment(c.var.deps.db, c.var.userId, c.req.valid('json')), 201),
  )
  .get('/:id', async (c) =>
    c.json(await getExperiment(c.var.deps.db, c.var.userId, idOf(c.req.param('id')))),
  )
  .patch('/:id', jsonBody(outcomeInputSchema), async (c) => {
    const { db } = c.var.deps;
    const tz = await timeZoneOf(db, c.var.userId);
    return c.json(
      await recordOutcome(db, c.var.userId, idOf(c.req.param('id')), c.req.valid('json'), tz),
    );
  });
