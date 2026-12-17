import { z } from 'zod';

export const profileSchema = z.object({
  consentVersion: z.number().int(),
  consentAt: z.string(),
  onboardedAt: z.string().nullable(),
  timeZone: z.string(),
});

export const meResponseSchema = z.object({
  profile: profileSchema.nullable(),
  goals: z.array(z.string()),
  needsConsent: z.boolean(),
});
export type MeResponse = z.infer<typeof meResponseSchema>;
