/* Converte o JSON exportado pelo app v1 (artifact) para o formato do v2.
   Itens de demonstração (demo: true) ficam de fora por padrão. */
import type { Completion, Experiment, InventoryItem, JournalEntry, MindSession, Quest, ReadingLog, ReadingNote, SkillId, UserBook, XpTx, XpType } from "./types";

export interface ImportPayload {
  prefs: { name?: string; priorities?: SkillId[]; frequency?: number; difficulty?: number; xpConfig?: Partial<Record<XpType, number>>; favorites?: string[]; maxLevel?: number };
  xp: XpTx[]; completions: Completion[]; quests: Quest[]; experiments: Experiment[]; mindfulness: MindSession[];
  journal: JournalEntry[]; inventory: InventoryItem[]; reads: Record<string, number>; books: UserBook[];
  readingLogs: ReadingLog[]; readingNotes: ReadingNote[]; achievements: Record<string, number>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const s = (v: unknown, max = 5000) => String(v ?? "").slice(0, max);
const n = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function fromLegacy(src: Any, { includeDemo = false } = {}): ImportPayload {
  const keep = (x: Any) => includeDemo || !x?.demo;
  const list = (k: string): Any[] => (Array.isArray(src?.[k]) ? src[k].filter(keep) : []);
  const p = src?.prefs ?? {};
  const bookId = (old: string) => "legacy-" + old;
  return {
    prefs: { name: p.name, priorities: p.priorities, frequency: p.frequency, difficulty: p.difficulty, xpConfig: p.xp, favorites: p.favorites },
    xp: list("xp").map(t => ({ id: s(t.id, 40), ts: n(t.ts), amount: Math.max(0, n(t.amt)), type: t.type, label: s(t.label, 200), src: s(t.src, 20), ref: s(t.src === "book" ? bookId(t.ref) : t.ref, 60), skills: t.skills ?? [] })),
    completions: list("done").map(d => ({ id: s(d.id, 40), ts: n(d.ts), activityId: s(d.act, 40), note: s(d.note), safety: !!d.safety, repeat: !!d.repeat })),
    quests: (Array.isArray(src?.quests) ? src.quests : []).map((q: Any) => ({ activityId: s(q.act, 40), status: q.status === "later" ? "later" : "active", ts: n(q.ts) })),
    experiments: list("exps").map(e => ({
      id: s(e.id, 40), ts: n(e.ts), status: e.status === "concluido" ? "concluido" : "planejado",
      situation: s(e.situation, 200), prediction: s(e.prediction), beliefBefore: e.beliefBefore ?? null, useBelief: e.beliefBefore != null,
      safety: e.safety ?? [], tryBehavior: s(e.tryBehavior, 300), plan: s(e.plan), diff: n(e.diff, 1),
      doneTs: e.doneTs ?? null, facts: s(e.facts), interp: s(e.interp), happened: e.happened ?? "", beliefAfter: e.beliefAfter ?? null,
      learning: s(e.learning), safetyDropped: !!e.safetyDropped
    })),
    mindfulness: list("mind").map(m => ({ id: s(m.id, 40), ts: n(m.ts), practiceId: s(m.pid, 40), plannedSecs: n(m.planned), secs: n(m.secs), note: s(m.note) })),
    journal: list("journal").map(j => ({ id: s(j.id, 40), ts: n(j.ts), kind: j.kind === "reflexao" ? "reflexao" : "diario", prompt: s(j.prompt, 300), text: s(j.text), selfEsteem: j.estima ?? null, confidence: j.conf ?? null })),
    inventory: list("inv").map(i => ({ id: s(i.id, 40), ts: n(i.ts), category: s(i.cat, 40), text: s(i.text, 160) })),
    reads: Object.fromEntries(Object.entries(src?.reads ?? {}).filter(([, v]: Any) => includeDemo || !v?.demo).map(([k, v]: Any) => [k, n(v?.ts ?? v)])),
    books: (Array.isArray(src?.books) ? src.books : []).map((b: Any) => ({ id: bookId(s(b.id, 40)), catalogId: /^b\d+$/.test(b.id) ? b.id : null, title: s(b.title, 160), author: s(b.author, 120), unit: s(b.unit, 20), total: n(b.total, 1), current: n(b.cur) })),
    readingLogs: list("rlog").map(r => ({ id: s(r.id, 40), ts: n(r.ts), bookId: bookId(s(r.book, 40)), from: n(r.from), to: n(r.to) })),
    readingNotes: list("notes").map(r => ({ id: s(r.id, 40), ts: n(r.ts), bookId: bookId(s(r.book, 40)), kind: ["nota", "conceito", "reflexao"].includes(r.kind) ? r.kind : "nota", text: s(r.text, 3000), activityId: r.act || null })),
    achievements: includeDemo ? Object.fromEntries(Object.entries(src?.ach ?? {}).map(([k, v]) => [k, n(v)])) : {}
  };
}
