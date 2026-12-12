import { describe, expect, it } from "vitest";
import { comeback, contactInput, needsConsent, NEW_CHARACTER, usageInput, CONSENT_VERSION, USAGE_SCREEN, USAGE_EVENTS } from "../src";
import type { UserState } from "../src";

const NOW = Date.UTC(2026, 11, 10, 15); // 12h em São Paulo
const D = 864e5;
const base = (xpTs: number[] = []): UserState => ({
  profile: { id: "u", name: "", priorities: ["atencao"], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: xpTs.map((ts, i) => ({ id: `x${i}`, ts, amount: 10, type: "pratica", label: "", src: "activity", ref: "a1", skills: [] })),
  completions: [], quests: [], experiments: [], mindfulness: [], journal: [], inventory: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {},
  rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});

describe("recomeço sem culpa", () => {
  it("quem nunca praticou não é recomeço", () => expect(comeback(base(), NOW)).toBeNull());
  it("1 ou 2 dias fora seguem a meta normal", () => {
    expect(comeback(base([NOW - D]), NOW)).toBeNull();
    expect(comeback(base([NOW - 2 * D]), NOW)).toBeNull();
  });
  it("3 dias ou mais sem registro viram recomeço", () => {
    expect(comeback(base([NOW - 3 * D]), NOW)).toEqual({ days: 3 });
    expect(comeback(base([NOW - 40 * D, NOW - 9 * D]), NOW)).toEqual({ days: 9 });
  });
  it("praticou hoje: some o recomeço e volta a meta normal", () => {
    expect(comeback(base([NOW - 5 * D, NOW - 60_000]), NOW)).toBeNull();
  });
  it("conta dias do calendário no fuso da pessoa", () => {
    // 23h de 7/12 em São Paulo (02h UTC de 8/12) → 10/12 ao meio-dia: 3 dias de calendário
    expect(comeback(base([Date.UTC(2026, 11, 8, 2)]), NOW)).toEqual({ days: 3 });
  });
});

describe("aceite e contato", () => {
  it("sem aceite, ou com versão antiga, precisa aceitar", () => {
    expect(needsConsent({})).toBe(true);
    expect(needsConsent({ consentAt: 1, consentVersion: CONSENT_VERSION - 1 })).toBe(true);
    expect(needsConsent({ consentAt: 1, consentVersion: CONSENT_VERSION })).toBe(false);
  });
  it("mensagem precisa de assunto válido e texto; e-mail de resposta é opcional", () => {
    expect(contactInput.safeParse({ topic: "dados", message: "Quero apagar meus dados" }).success).toBe(true);
    expect(contactInput.safeParse({ topic: "dados", message: "oi" }).success).toBe(false);
    expect(contactInput.safeParse({ topic: "x", message: "mensagem longa" }).success).toBe(false);
    expect(contactInput.safeParse({ topic: "outro", message: "mensagem longa", replyTo: "nao-e-email" }).success).toBe(false);
    expect(contactInput.safeParse({ topic: "outro", message: "mensagem longa", replyTo: "" }).success).toBe(true);
  });
});

describe("contagem anônima", () => {
  it("só aceita eventos da lista", () => {
    expect(usageInput.safeParse({ events: ["tela:hoje", "hoje:parar"] }).success).toBe(true);
    expect(usageInput.safeParse({ events: ["usuario:123"] }).success).toBe(false);
  });
  it("toda tela contada está na lista", () => {
    for (const e of Object.values(USAGE_SCREEN)) expect(USAGE_EVENTS).toContain(e);
  });
});
