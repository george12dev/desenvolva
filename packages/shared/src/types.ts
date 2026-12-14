/* Tipos compartilhados entre API e web. Datas trafegam como epoch em milissegundos. */
import type { RpgState } from "./rpg";
import type { Checkin } from "./checkin";
import type { Mood } from "./mood";
import type { TrailProgress } from "./trails";

export type SkillId = "atencao" | "mindful" | "estima" | "confianca" | "coragem" | "autonomia";
/** Áreas novas que também podem ficar em destaque (docs/specs/novas-areas.md). */
export type FocusAreaId = "comunica" | "corpo" | "autocomp" | "valores";
/** O que pode ser marcado em "Áreas em destaque": uma habilidade ou uma área nova. */
export type PriorityId = SkillId | FocusAreaId;
export type XpType = "mindfulness" | "reflexao" | "leitura" | "experimento" | "seguranca" | "aprendizado" | "pratica";
export type CountKey = "experiments" | "mindfulness" | "learnings" | "areas" | "inventory" | "reads" | "xp";
export type ModuleId = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J";

export interface Skill { id: SkillId; name: string; short: string; color: string; icon: string; desc: string }
export interface Level { n: number; name: string; xp: number; color: string; desc: string; conds: { k: CountKey; min: number; label: string }[] }
export interface Region { id: string; name: string; skill: SkillId; desc: string; explore: string; unlock: string }
export interface Activity {
  id: string; module: ModuleId; name: string; skills: SkillId[]; type: XpType;
  period: "diaria" | "semanal"; diff: number; dur: number; ctx: string;
  safety?: boolean; challenge?: boolean; lab?: boolean; inventory?: boolean;
  desc: string; goal: string; steps: string[];
}
export interface Practice { id: string; name: string; skills: SkillId[]; goal: string; cues: string[] }
export interface Lesson { id: string; module: ModuleId; title: string; skills: SkillId[]; mins: number; body: string[]; tryIt: string }
export interface Stoic { id: string; author: string; concept: string; skills: SkillId[]; explain: string; apply: string; question: string; action: string }
export interface CatalogBook { id: string; title: string; author: string; unit: string; total: number; summary: string; skills: SkillId[] }
export interface Achievement { id: string; name: string; desc: string }
export interface InventoryCat { id: string; label: string; hint: string }

/** Conteúdo completo entregue pela API em GET /content. */
export interface Content {
  skills: Skill[];
  xpTypes: Record<XpType, { label: string; xp: number }>;
  levels: Level[];
  regions: Region[];
  contexts: Record<string, string>;
  activities: Activity[];
  practices: Practice[];
  lessons: Lesson[];
  stoic: Stoic[];
  inventoryCats: InventoryCat[];
  reflections: string[];
  safetySuggestions: string[];
  books: CatalogBook[];
  achievements: Achievement[];
  principle: string;
}

/** Tipos de conteúdo editáveis (tabela content_items). */
export const CONTENT_TYPES = ["activity", "practice", "lesson", "stoic", "book", "reflection", "safety"] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

/* ---------- dados do usuário ---------- */
export interface Profile {
  id: string; name: string; email?: string | null;
  priorities: PriorityId[]; frequency: number; difficulty: number;
  xpConfig: Record<XpType, number>; favorites: string[];
  timezone: string; onboarded: boolean; tourDone: boolean; isAdmin: boolean;
  maxLevel: number; reroll: { day: string; n: number }; createdAt: number;
  reminder: Reminder;
  /** Esconde a camada de jogo (classe, níveis de RPG) e deixa só a prática. */
  rpgHidden: boolean;
  /** Aceite do uso de dados sensíveis (ms) e versão do texto aceito. Vazio = ainda não aceitou. */
  consentAt?: number | null; consentVersion?: number | null;
}
/** Lembrete opcional e gentil. days: 0 = domingo … 6 = sábado. time: "HH:MM" no fuso do usuário.
    time2: segundo horário opcional ("" = só um por dia). Nunca mais de dois por dia. */
export interface Reminder { enabled: boolean; time: string; time2?: string; days: number[] }
export const DEFAULT_REMINDER: Reminder = { enabled: false, time: "19:00", days: [0, 1, 2, 3, 4, 5, 6] };
export interface XpTx { id: string; ts: number; amount: number; type: XpType; label: string; src: string; ref: string; skills: SkillId[] }
export interface Completion { id: string; ts: number; activityId: string; note: string; safety: boolean; repeat: boolean }
export interface Quest { activityId: string; status: "active" | "later"; ts: number }
export type Happened = "nao" | "parcial" | "sim" | "incerto";
export interface Experiment {
  id: string; ts: number; status: "planejado" | "concluido";
  situation: string; prediction: string; beliefBefore: number | null; useBelief: boolean;
  safety: string[]; tryBehavior: string; plan: string; diff: number;
  doneTs: number | null; facts: string; interp: string; happened: Happened | "";
  beliefAfter: number | null; learning: string; safetyDropped: boolean;
  /** Dia em que a pessoa pretende fazer (AAAA-MM-DD), opcional. Antes dele a Meta de hoje não sugere o experimento. */
  planDay: string | null;
}
export interface MindSession { id: string; ts: number; practiceId: string; plannedSecs: number; secs: number; note: string }
export interface JournalEntry { id: string; ts: number; kind: "diario" | "reflexao"; prompt: string; text: string; selfEsteem: number | null; confidence: number | null }
export interface InventoryItem { id: string; ts: number; category: string; text: string }
export interface UserBook { id: string; catalogId: string | null; title: string; author: string; unit: string; total: number; current: number }
export interface ReadingLog { id: string; ts: number; bookId: string; from: number; to: number }
export interface ReadingNote { id: string; ts: number; bookId: string; kind: "nota" | "conceito" | "reflexao"; text: string; activityId: string | null }

/** Estado completo do usuário em GET /state. */
export interface UserState {
  profile: Profile;
  xp: XpTx[];
  completions: Completion[];
  quests: Quest[];
  experiments: Experiment[];
  mindfulness: MindSession[];
  journal: JournalEntry[];
  inventory: InventoryItem[];
  reads: Record<string, number>;
  books: UserBook[];
  readingLogs: ReadingLog[];
  readingNotes: ReadingNote[];
  achievements: Record<string, number>;
  /** Pergunta da quinzena (0 a 10), sem XP. */
  checkins: Checkin[];
  /** Como estou agora: ansiedade 0–10 e humor opcional, sem XP (docs/specs/como-estou-agora.md). */
  moods?: Mood[];
  rpg: RpgState;
  /** Trilhas guiadas começadas: "trilha:<id>" → progresso (docs/specs/trilhas.md). */
  trails?: Record<string, TrailProgress>;
}

/** Resposta de toda ação que pode render XP. */
export interface ActionResult {
  xp: number; achievements: Achievement[]; levelUp: number | null; id?: string;
  /** Subidas de nível de base e de classe nesta ação, e se uma nova classe ficou disponível. */
  rpg?: { base: number | null; job: number | null; advance: boolean; items: string[] };
  /** Estado completo depois da ação: o app usa direto, sem pedir /v1/state de novo. */
  state?: UserState;
}
