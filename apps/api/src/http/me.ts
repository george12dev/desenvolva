import { Hono } from 'hono';
import { z } from 'zod';
import { deleteAccountData, exportData } from '../app/account';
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
  .post('/onboarding', async (c) => c.json(await completeOnboarding(c.var.deps.db, c.var.userId)))
  .get('/export', async (c) => {
    const data = await exportData(c.var.deps.db, c.var.userId);
    c.header('Content-Disposition', 'attachment; filename="desenvolva-meus-dados.json"');
    c.header('Cache-Control', 'no-store');
    return c.json(data);
  })
  .delete('/', jsonBody(z.object({ confirm: z.literal('apagar') })), async (c) => {
    const { db, deleteAuthUser } = c.var.deps;
    // Primeiro o login: se falhar, nada foi apagado e a pessoa pode tentar de novo.
    if (deleteAuthUser) await deleteAuthUser(c.var.userId);
    await deleteAccountData(db, c.var.userId);
    return c.body(null, 204);
  });
