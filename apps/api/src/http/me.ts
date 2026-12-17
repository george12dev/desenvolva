import { Hono } from 'hono';
import { consentInputSchema, goalsInputSchema } from '@desenvolva/core';
import { acceptConsent, completeOnboarding, getMe, setGoals } from '../app/profile';
import type { AppEnv } from './types';
import { jsonBody } from './validate';

export const meRoutes = new Hono<AppEnv>()
  .get('/', async (c) => c.json(await getMe(c.var.deps.db, c.var.userId)))
  .put('/consent', jsonBody(consentInputSchema), async (c) =>
    c.json(await acceptConsent(c.var.deps.db, c.var.userId, c.req.valid('json').version)),
  )
  .put('/goals', jsonBody(goalsInputSchema), async (c) =>
    c.json(await setGoals(c.var.deps.db, c.var.userId, c.req.valid('json').goals)),
  )
  .post('/onboarding', async (c) => c.json(await completeOnboarding(c.var.deps.db, c.var.userId)));
