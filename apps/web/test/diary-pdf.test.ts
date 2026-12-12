import { describe, expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import { buildContent, buildDiary, NEW_CHARACTER, type UserState } from "@desenvolva/shared";
import { diaryPdf, pdfSafe } from "../src/lib/diary-pdf";

const NOW = Date.UTC(2026, 11, 12, 15), D = 864e5;
const state = (): UserState => ({
  profile: { id: "u", name: "Ana", priorities: [], frequency: 4, difficulty: 2, xpConfig: {} as never, favorites: [], timezone: "America/Sao_Paulo", onboarded: true, tourDone: false, isAdmin: false, maxLevel: 1, reroll: { day: "", n: 0 }, createdAt: 0, reminder: { enabled: false, time: "19:00", days: [] }, rpgHidden: false },
  xp: [], quests: [], mindfulness: [], reads: {}, books: [], readingLogs: [], readingNotes: [], achievements: {}, checkins: [{ id: "k", ts: NOW - 2 * D, score: 6 }],
  completions: Array.from({ length: 30 }, (_, i) => ({ id: "c" + i, ts: NOW - i * 3600e3, activityId: "a1", note: `Nota ${i}: reparei no ipê florido, na cor do céu e nos sons da praça — “sem pressa” 🙂`, safety: false, repeat: false })),
  experiments: [{ id: "e1", ts: NOW - 5 * D, status: "concluido", situation: "Perguntar na reunião", prediction: "Vão rir de mim e eu vou travar.", beliefBefore: 80, useBelief: true, safety: ["Ensaiar a frase"], tryBehavior: "Perguntar sem ensaiar", plan: "", diff: 2, doneTs: NOW - 4 * D, facts: "Responderam normalmente e a reunião seguiu.", interp: "", happened: "nao", beliefAfter: 30, learning: "Ninguém riu. A ansiedade passou em dois minutos.", safetyDropped: true }],
  journal: [], inventory: [{ id: "i", ts: NOW - 3 * D, category: "qualidades", text: "Sou leal com os amigos" }],
  rpg: { character: NEW_CHARACTER(0), skills: {}, thoughts: [{ id: "t", ts: NOW - D, monsterId: "holofote", thought: "Todos estão me olhando", response: "Cada um estava no próprio celular", kind: "visao" }], cards: {}, items: {}, equipment: {}, sockets: {}, bosses: [], quests: {} }
});

describe("PDF do diário", () => {
  it("tira emoji e mantém acentos e aspas", () => {
    expect(pdfSafe("ação “ok” 🙂 ç")).toBe("ação “ok” ç");
  });
  it("gera um PDF com várias páginas", async () => {
    const blob = await diaryPdf(buildDiary(state(), buildContent(null), "30", NOW), "America/Sao_Paulo");
    const buf = Buffer.from(await blob.arrayBuffer());
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    if (process.env.DIARY_PDF_OUT) writeFileSync(process.env.DIARY_PDF_OUT, buf);
    expect(buf.toString("latin1")).toMatch(/\/Count [2-9]/);
  });
});
