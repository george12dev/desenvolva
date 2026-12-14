/* Validação de entrada (API) e de conteúdo editável (admin). */
import { z } from "zod";

const skill = z.enum(["atencao", "mindful", "estima", "confianca", "coragem", "autonomia"]);
const priority = z.enum([...skill.options, "comunica", "corpo", "autocomp", "valores"]);
const xpType = z.enum(["mindfulness", "reflexao", "leitura", "experimento", "seguranca", "aprendizado", "pratica"]);
const text = (max = 2000) => z.string().trim().max(max);
const rating = (max: number) => z.number().int().min(0).max(max).nullable();

export const prefsInput = z.object({
  name: text(40).optional(),
  // Áreas em destaque: quantas quiser (todas ou nenhuma). Só dão um empurrão nas sugestões.
  priorities: z.array(priority).max(priority.options.length).optional(),
  frequency: z.number().int().min(1).max(7).optional(),
  difficulty: z.number().int().min(1).max(3).optional(),
  xpConfig: z.record(xpType, z.number().int().min(0).max(200)).optional(),
  favorites: z.array(z.string().max(40)).max(200).optional(),
  timezone: text(60).optional(),
  onboarded: z.boolean().optional(),
  tourDone: z.boolean().optional(),
  rpgHidden: z.boolean().optional(),
  reminder: z.object({
    enabled: z.boolean(),
    time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    time2: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/).optional(),
    days: z.array(z.number().int().min(0).max(6)).max(7)
  }).optional()
});

export const pushSubInput = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().min(10).max(200), auth: z.string().min(4).max(100) })
});
export const pushUnsubInput = z.object({ endpoint: z.string().url().max(1000) });

export const completeInput = z.object({ note: text().default(""), safety: z.boolean().default(false), repeat: z.boolean().default(false) });
export const questInput = z.object({ status: z.enum(["active", "later"]) });

export const experimentPlanInput = z.object({
  situation: text(200).min(1),
  prediction: text().min(1),
  beliefBefore: rating(100).default(null),
  useBelief: z.boolean().default(true),
  safety: z.array(text(80)).max(30).default([]),
  tryBehavior: text(300).min(1),
  plan: text().min(1),
  diff: z.number().int().min(1).max(3).default(1),
  /** Dia planejado (opcional). Spec docs/specs/dentro-fora-habito-cartao.md */
  planDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().default(null)
});
export const experimentResultInput = z.object({
  facts: text().default(""),
  interp: text().default(""),
  learning: text().default(""),
  happened: z.enum(["nao", "parcial", "sim", "incerto", ""]).default(""),
  beliefAfter: rating(100).default(null),
  safetyDropped: z.boolean().default(false)
});
export const experimentFullInput = experimentPlanInput.extend(experimentResultInput.shape);

export const mindInput = z.object({ practiceId: z.string().max(40), plannedSecs: z.number().int().min(0).max(7200), secs: z.number().int().min(0).max(7200), note: text().default("") });
/** Pergunta da quinzena: um número de 0 a 10. */
export const checkinInput = z.object({ score: z.number().int().min(0).max(10) });
/** Como estou agora: ansiedade 0 a 10 e humor 1 a 5 (opcional). */
export const moodInput = z.object({ anxiety: z.number().int().min(0).max(10), mood: z.number().int().min(1).max(5).nullable().default(null) });
export const journalInput = z.object({ prompt: text(300).default(""), text: text(5000).min(1), selfEsteem: rating(10).default(null), confidence: rating(10).default(null) });
export const inventoryInput = z.object({ category: z.string().max(40), text: text(160).min(1) });
export const bookInput = z.object({ title: text(160).min(1), author: text(120).default(""), unit: text(20).default("páginas"), total: z.number().int().min(1).max(100000) });
export const bookPatchInput = z.object({ total: z.number().int().min(1).max(100000).optional(), title: text(160).optional(), author: text(120).optional() });
export const readingLogInput = z.object({ to: z.number().int().min(0).max(100000), total: z.number().int().min(1).max(100000).optional() });
export const noteInput = z.object({ kind: z.enum(["nota", "conceito", "reflexao"]), text: text(3000).min(1), activityId: z.string().max(40).nullable().default(null) });

export const classInput = z.object({ classId: z.string().max(40) });
export const thoughtInput = z.object({ monsterId: z.string().max(40).default(""), thought: text(500).default(""), response: text(1000).min(1), kind: z.enum(["visao", "acao", "nada"]).default("visao") });
export const cardInput = z.object({ thoughtId: z.string().max(40) });
export const bossInput = z.object({ region: z.enum(["floresta", "vale", "montanhas", "jardim", "templo", "horizonte"]), title: text(160).min(1), steps: z.array(text(200).min(1)).min(3).max(5) });
export const bossStepInput = z.object({ prediction: text(1000).min(1), facts: text(2000).default(""), learning: text(2000).default(""), safetyDropped: z.boolean().default(false) });
export const equipInput = z.object({ slot: z.enum(["cabeca", "corpo", "mao", "pes", "acessorio1", "acessorio2"]), itemId: z.string().max(40).nullable() });
export const socketInput = z.object({ itemId: z.string().max(40), index: z.number().int().min(0).max(1), monsterId: z.string().max(40).nullable() });

/* ---------- conteúdo editável ---------- */
const id = z.string().trim().min(1).max(40).regex(/^[a-z0-9_-]+$/i, "Use letras, números, - ou _");
const moduleId = z.enum(["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"]);
export const contentSchemas = {
  activity: z.object({
    id, module: moduleId, name: text(120).min(1), skills: z.array(skill).min(1), type: xpType,
    period: z.enum(["diaria", "semanal"]), diff: z.number().int().min(1).max(3), dur: z.number().int().min(1).max(600),
    ctx: z.string().max(30), safety: z.boolean().optional(), challenge: z.boolean().optional(), lab: z.boolean().optional(), inventory: z.boolean().optional(),
    desc: text(400).min(1), goal: text(400).min(1), steps: z.array(text(400).min(1)).min(1)
  }),
  practice: z.object({ id, name: text(120).min(1), skills: z.array(skill).min(1), goal: text(400).min(1), cues: z.array(text(300).min(1)).min(2) }),
  lesson: z.object({ id, module: moduleId, title: text(160).min(1), skills: z.array(skill).min(1), mins: z.number().int().min(1).max(60), body: z.array(text(2000).min(1)).min(1), tryIt: text(400).min(1) }),
  stoic: z.object({ id, author: text(60).min(1), concept: text(160).min(1), skills: z.array(skill).min(1), explain: text(600).min(1), apply: text(600).min(1), question: text(300).min(1), action: text(400).min(1) }),
  book: z.object({ id, title: text(160).min(1), author: text(120).min(1), unit: text(20).min(1), total: z.number().int().min(1), summary: text(800).min(1), skills: z.array(skill).min(1) }),
  reflection: z.object({ id, text: text(300).min(1) }),
  safety: z.object({ id, text: text(80).min(1) })
};

/* ---------- importação do app v1 (JSON exportado) ---------- */
export const legacyExport = z.object({ v: z.literal(1) }).passthrough();
