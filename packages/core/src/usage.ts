/** Eventos anônimos contados por dia. Lista fechada: nada fora dela é gravado. */
export const USAGE_EVENTS = ['onboarding-fim', 'experiencia-escolhida', 'como-foi'] as const;
export type UsageEvent = (typeof USAGE_EVENTS)[number];
