import { describe, expect, it } from 'vitest';
import { routeFor } from './useMe';

const profile = { consentVersion: 1, consentAt: 'x', timeZone: 'America/Sao_Paulo' };

describe('para onde ir', () => {
  it('sem login vai para Entrar', () => {
    expect(routeFor({ status: 'signed-out' })).toBe('/entrar/');
  });
  it('sem aceite ou sem onboarding vai para Começar', () => {
    expect(
      routeFor({ status: 'ready', me: { profile: null, goals: [], needsConsent: true } }),
    ).toBe('/comecar/');
    expect(
      routeFor({
        status: 'ready',
        me: { profile: { ...profile, onboardedAt: null }, goals: ['a'], needsConsent: false },
      }),
    ).toBe('/comecar/');
  });
  it('com tudo pronto fica onde está', () => {
    expect(
      routeFor({
        status: 'ready',
        me: { profile: { ...profile, onboardedAt: 'y' }, goals: ['a'], needsConsent: false },
      }),
    ).toBeNull();
  });
  it('carregando ou com erro não redireciona', () => {
    expect(routeFor({ status: 'loading' })).toBeNull();
    expect(routeFor({ status: 'error', message: 'x' })).toBeNull();
  });
});
