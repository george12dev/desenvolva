/* Converte o JSON exportado pelo app v1 (artifact) para o formato do v2.
   Itens de demonstração (demo: true) ficam de fora por padrão. */
import type { Completion, Experiment, InventoryItem, JournalEntry, MindSession, Quest, SkillId, XpTx, XpType } from "./types";

export interface ImportPayload {
  prefs: { name?: string; priorities?: SkillId[]; frequency?: number; difficulty?: number; xpConfig?: Partial<Record<XpType, number>>; favorites?: string[]; maxLevel?: number };
  xp: XpTx[]; completions: Completion[]; quests: Quest[]; experiments: Experiment[]; mindfulness: MindSession[];
  journal: JournalEntry[]; inventory: InventoryItem[]; reads: Record<string, number>; achievements: Record<string, number>;
}

 
type Any = any;
const s = (v: unknown, max = 5000) => String(v ?? "").slice(0, max);
const n = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function fromLegacy(src: Any, { includeDemo = false } = {}): ImportPayload {
  const keep = (x: Any) => includeDemo || !x?.demo;
  const list = (k: string): Any[] => (Array.isArray(src?.[k]) ? src[k].filter(keep) : []);
  const p = src?.prefs ?? {};
  return {
    prefs: { name: p.name, priorities: p.priorities, frequency: p.frequency, difficulty: p.difficulty, xpConfig: p.xp, favorites: p.favorites },
    xp: list("xp").map(t => ({ id: s(t.id, 40), ts: n(t.ts), amount: Math.max(0, n(t.amt)), type: t.type, label: s(t.label, 200), src: s(t.src, 20), ref: s(t.ref, 60), skills: t.skills ?? [] })),
    completions: list("done").map(d => ({ id: s(d.id, 40), ts: n(d.ts), activityId: s(d.act, 40), note: s(d.note), safety: !!d.safety, repeat: !!d.repeat })),
    quests: (Array.isArray(src?.quests) ? src.quests : []).map((q: Any) => ({ activityId: s(q.act, 40), status: q.status === "later" ? "later" : "active", ts: n(q.ts) })),
    experiments: list("exps").map(e => ({
      id: s(e.id, 40), ts: n(e.ts), status: e.status === "concluido" ? "concluido" : "planejado",
      situation: s(e.situation, 200), prediction: s(e.prediction), beliefBefore: e.beliefBefore ?? null, useBelief: e.beliefBefore != null,
      safety: e.safety ?? [], tryBehavior: s(e.tryBehavior, 300), plan: s(e.plan), diff: n(e.diff, 1),
      doneTs: e.doneTs ?? null, facts: s(e.facts), interp: s(e.interp), happened: e.happened ?? "", beliefAfter: e.beliefAfter ?? null,
      learning: s(e.learning), safetyDropped: !!e.safetyDropped, planDay: null
    })),
    mindfulness: list("mind").map(m => ({ id: s(m.id, 40), ts: n(m.ts), practiceId: s(m.pid, 40), plannedSecs: n(m.planned), secs: n(m.secs), note: s(m.note) })),
    journal: list("journal").map(j => ({ id: s(j.id, 40), ts: n(j.ts), kind: j.kind === "reflexao" ? "reflexao" : "diario", prompt: s(j.prompt, 300), text: s(j.text), selfEsteem: j.estima ?? null, confidence: j.conf ?? null })),
    inventory: list("inv").map(i => ({ id: s(i.id, 40), ts: n(i.ts), category: s(i.cat, 40), text: s(i.text, 160) })),
    reads: Object.fromEntries(Object.entries(src?.reads ?? {}).filter(([, v]: Any) => includeDemo || !v?.demo).map(([k, v]: Any) => [k, n(v?.ts ?? v)])),
    achievements: includeDemo ? Object.fromEntries(Object.entries(src?.ach ?? {}).map(([k, v]) => [k, n(v)])) : {}
  };
}
