/* Esquema do banco (Postgres). user_id é o id do usuário no Supabase Auth.
   A API acessa com um papel privilegiado e sempre filtra por user_id.
   RLS fica ligado em todas as tabelas (migração 0001) para bloquear acesso direto pela chave anônima. */
import { bigint, boolean, date, index, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";

const ts = (name = "ts") => timestamp(name, { withTimezone: true, mode: "date" }).notNull().defaultNow();

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  email: text("email"),
  name: text("name").notNull().default(""),
  priorities: text("priorities").array().notNull().default(["atencao", "coragem"]),
  frequency: smallint("frequency").notNull().default(4),
  difficulty: smallint("difficulty").notNull().default(2),
  xpConfig: jsonb("xp_config").$type<Record<string, number>>().notNull().default({}),
  favorites: text("favorites").array().notNull().default([]),
  timezone: text("timezone").notNull().default("America/Sao_Paulo"),
  onboarded: boolean("onboarded").notNull().default(false),
  tourDone: boolean("tour_done").notNull().default(false),
  isAdmin: boolean("is_admin").notNull().default(false),
  maxLevel: smallint("max_level").notNull().default(1),
  reroll: jsonb("reroll").$type<{ day: string; n: number }>().notNull().default({ day: "", n: 0 }),
  booksSeeded: boolean("books_seeded").notNull().default(false),
  reminder: jsonb("reminder").$type<{ enabled: boolean; time: string; time2?: string; days: number[] }>().notNull().default({ enabled: false, time: "19:00", days: [0, 1, 2, 3, 4, 5, 6] }),
  /** Dia (no fuso do usuário) e horários já enviados, "AAAA-MM-DD:12". Sem ":", vale só o primeiro horário (formato antigo). */
  reminderSent: text("reminder_sent").notNull().default(""),
  rpgHidden: boolean("rpg_hidden").notNull().default(false),
  /** Aceite do uso de dados sensíveis (LGPD, art. 11): quando e qual versão do texto. Sem aceite, o app não abre. */
  consentAt: timestamp("consent_at", { withTimezone: true, mode: "date" }),
  consentVersion: smallint("consent_version"),
  createdAt: ts("created_at")
});

/** Personagem da camada RPG (um por usuário). O XP de classe é o XP total menos class_xp_base. */
export const characters = pgTable("characters", {
  userId: uuid("user_id").primaryKey(),
  classId: text("class_id").notNull().default("aprendiz"),
  classXpBase: integer("class_xp_base").notNull().default(0),
  classAt: ts("class_at"),
  firstClassId: text("first_class_id"),
  firstClassLevel: smallint("first_class_level"),
  repickUsed: boolean("repick_used").notNull().default(false)
});

/** Habilidades da árvore: etapas compradas com pontos (1 = desbloqueada, 2 e 3 = aprofundada). */
export const skillsLearned = pgTable("skills_learned", {
  userId: uuid("user_id").notNull(),
  skillId: text("skill_id").notNull(),
  tier: smallint("tier").notNull().default(1),
  ts: ts()
}, t => [primaryKey({ columns: [t.userId, t.skillId] })]);

/** Pensamentos registrados: o monstro (padrão), o pensamento e a resposta (outra visão ou ação feita mesmo assim). */
export const thoughtRecords = pgTable("thought_records", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  monsterId: text("monster_id").notNull(),
  thought: text("thought").notNull().default(""),
  response: text("response").notNull(),
  kind: text("kind").notNull().default("visao")
}, t => [index("thoughts_user_idx").on(t.userId)]);

/** Cartas de Aprendizado: uma por monstro, apontando para a resposta escolhida. */
export const cards = pgTable("cards", {
  userId: uuid("user_id").notNull(),
  monsterId: text("monster_id").notNull(),
  thoughtId: text("thought_id").notNull(),
  ts: ts()
}, t => [primaryKey({ columns: [t.userId, t.monsterId] })]);

/** Itens ganhos. Ficam guardados para sempre, mesmo que a condição deixe de valer. */
export const userItems = pgTable("user_items", {
  userId: uuid("user_id").notNull(),
  itemId: text("item_id").notNull(),
  ts: ts()
}, t => [primaryKey({ columns: [t.userId, t.itemId] })]);

/** Itens equipados por espaço (cabeça, corpo, mão, pés, acessório 1 e 2). */
export const equipment = pgTable("equipment", {
  userId: uuid("user_id").notNull(),
  slot: text("slot").notNull(),
  itemId: text("item_id").notNull()
}, t => [primaryKey({ columns: [t.userId, t.slot] })]);

/** Cartas encaixadas em itens. */
export const sockets = pgTable("item_sockets", {
  userId: uuid("user_id").notNull(),
  itemId: text("item_id").notNull(),
  idx: smallint("idx").notNull(),
  monsterId: text("monster_id").notNull()
}, t => [primaryKey({ columns: [t.userId, t.itemId, t.idx] })]);

/** Chefes: situações reais escolhidas pelo usuário, com escada de 3 a 5 degraus. */
export const bosses = pgTable("bosses", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  region: text("region").notNull(),
  title: text("title").notNull(),
  steps: jsonb("steps").$type<{ text: string; doneTs: number | null; experimentId: string | null }[]>().notNull(),
  defeatedAt: timestamp("defeated_at", { withTimezone: true, mode: "date" })
}, t => [index("bosses_user_idx").on(t.userId)]);

/** Missões de mentores aceitas (sem prazo). */
export const questProgress = pgTable("quest_progress", {
  userId: uuid("user_id").notNull(),
  mentorId: text("mentor_id").notNull(),
  startedAt: ts("started_at"),
  doneAt: timestamp("done_at", { withTimezone: true, mode: "date" }),
  /** Só trilhas ("trilha:<id>"): quando ficou ativa por último e quando foi pausada por último. */
  activeAt: timestamp("active_at", { withTimezone: true, mode: "date" }),
  pausedAt: timestamp("paused_at", { withTimezone: true, mode: "date" })
}, t => [primaryKey({ columns: [t.userId, t.mentorId] })]);

/** Inscrições de notificação (Web Push) de cada aparelho. */
export const pushSubscriptions = pgTable("push_subscriptions", {
  endpoint: text("endpoint").primaryKey(),
  userId: uuid("user_id").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: ts("created_at")
}, t => [index("push_subscriptions_user_idx").on(t.userId)]);

/** Chaves do servidor geradas uma vez e guardadas (hoje só as chaves VAPID dos lembretes). */
export const appKeys = pgTable("app_keys", {
  name: text("name").primaryKey(),
  value: text("value").notNull(),
  createdAt: ts("created_at")
});

/** Pedidos já aplicados (chave enviada pelo app), para a fila offline não duplicar registros. */
export const appliedRequests = pgTable("applied_requests", {
  key: text("key").primaryKey(),
  userId: uuid("user_id").notNull(),
  createdAt: ts("created_at")
});

/** Mensagens do formulário "Falar com o responsável" (LGPD: canal com o controlador, sem mostrar e-mail).
    user_id fica vazio quando quem escreve não está conectado; reply_to só se a pessoa quiser resposta. */
export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id"),
  topic: text("topic").notNull(),
  message: text("message").notNull(),
  replyTo: text("reply_to"),
  createdAt: ts("created_at"),
  handledAt: timestamp("handled_at", { withTimezone: true, mode: "date" })
}, t => [index("contact_messages_created_idx").on(t.createdAt)]);

/** Contagem anônima de uso: só (dia, evento, quantidade). Nenhum id de pessoa, aparelho ou IP. */
export const usageCounts = pgTable("usage_counts", {
  day: text("day").notNull(),
  event: text("event").notNull(),
  count: integer("count").notNull().default(0)
}, t => [primaryKey({ columns: [t.day, t.event] })]);

export const xpTransactions = pgTable("xp_transactions", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  amount: integer("amount").notNull(),
  type: text("type").notNull(),
  label: text("label").notNull(),
  src: text("src").notNull(),
  ref: text("ref").notNull(),
  skills: text("skills").array().notNull().default([])
}, t => [index("xp_user_idx").on(t.userId, t.ts)]);

export const completions = pgTable("activity_completions", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  activityId: text("activity_id").notNull(),
  note: text("note").notNull().default(""),
  safety: boolean("safety").notNull().default(false),
  repeat: boolean("repeat").notNull().default(false)
}, t => [index("completions_user_idx").on(t.userId)]);

export const quests = pgTable("quests", {
  userId: uuid("user_id").notNull(),
  activityId: text("activity_id").notNull(),
  status: text("status").notNull(),
  ts: ts()
}, t => [primaryKey({ columns: [t.userId, t.activityId] })]);

export const experiments = pgTable("experiments", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  status: text("status").notNull().default("planejado"),
  situation: text("situation").notNull(),
  prediction: text("prediction").notNull(),
  beliefBefore: smallint("belief_before"),
  useBelief: boolean("use_belief").notNull().default(true),
  safety: text("safety").array().notNull().default([]),
  tryBehavior: text("try_behavior").notNull().default(""),
  plan: text("plan").notNull().default(""),
  diff: smallint("diff").notNull().default(1),
  doneAt: timestamp("done_at", { withTimezone: true, mode: "date" }),
  facts: text("facts").notNull().default(""),
  interp: text("interp").notNull().default(""),
  happened: text("happened").notNull().default(""),
  beliefAfter: smallint("belief_after"),
  learning: text("learning").notNull().default(""),
  safetyDropped: boolean("safety_dropped").notNull().default(false),
  planDay: date("plan_day", { mode: "string" })
}, t => [index("experiments_user_idx").on(t.userId)]);

/** Pergunta da quinzena (0 a 10). Nunca rende XP. */
export const checkins = pgTable("checkins", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  score: smallint("score").notNull()
}, t => [index("checkins_user_idx").on(t.userId)]);

/** Como estou agora: ansiedade 0–10 e humor 1–5 (opcional), quantas vezes quiser. Nunca rende XP. */
export const moods = pgTable("moods", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  anxiety: smallint("anxiety").notNull(),
  mood: smallint("mood")
}, t => [index("moods_user_idx").on(t.userId)]);

export const mindfulness = pgTable("mindfulness_sessions", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  practiceId: text("practice_id").notNull(),
  plannedSecs: integer("planned_secs").notNull(),
  secs: integer("secs").notNull(),
  note: text("note").notNull().default("")
}, t => [index("mind_user_idx").on(t.userId)]);

export const journal = pgTable("journal_entries", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  kind: text("kind").notNull(),
  prompt: text("prompt").notNull().default(""),
  text: text("text").notNull(),
  selfEsteem: smallint("self_esteem"),
  confidence: smallint("confidence")
}, t => [index("journal_user_idx").on(t.userId)]);

export const inventory = pgTable("value_inventory", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  ts: ts(),
  category: text("category").notNull(),
  text: text("text").notNull()
}, t => [index("inventory_user_idx").on(t.userId)]);

export const reads = pgTable("content_reads", {
  userId: uuid("user_id").notNull(),
  contentId: text("content_id").notNull(),
  ts: ts()
}, t => [primaryKey({ columns: [t.userId, t.contentId] })]);

export const books = pgTable("user_books", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  catalogId: text("catalog_id"),
  title: text("title").notNull(),
  author: text("author").notNull().default(""),
  unit: text("unit").notNull().default("páginas"),
  total: integer("total").notNull(),
  current: integer("current").notNull().default(0)
}, t => [index("books_user_idx").on(t.userId)]);

export const readingLogs = pgTable("reading_logs", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  bookId: text("book_id").notNull(),
  ts: ts(),
  from: integer("from_unit").notNull(),
  to: integer("to_unit").notNull()
}, t => [index("rlogs_user_idx").on(t.userId)]);

export const readingNotes = pgTable("reading_notes", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull(),
  bookId: text("book_id").notNull(),
  ts: ts(),
  kind: text("kind").notNull(),
  text: text("text").notNull(),
  activityId: text("activity_id")
}, t => [index("rnotes_user_idx").on(t.userId)]);

export const userAchievements = pgTable("user_achievements", {
  userId: uuid("user_id").notNull(),
  achievementId: text("achievement_id").notNull(),
  ts: ts()
}, t => [primaryKey({ columns: [t.userId, t.achievementId] })]);

/** Conteúdo editável: atividades, práticas, lições, estoicismo, livros, reflexões e sugestões. */
export const contentItems = pgTable("content_items", {
  type: text("type").notNull(),
  id: text("id").notNull(),
  data: jsonb("data").notNull(),
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
  updatedAt: ts("updated_at"),
  version: bigint("version", { mode: "number" }).notNull().default(1)
}, t => [primaryKey({ columns: [t.type, t.id] })]);

/** Tabelas com dados do usuário (para exportar e excluir). */
export const userTables = [characters, skillsLearned, thoughtRecords, cards, userItems, equipment, sockets, bosses, questProgress, xpTransactions, completions, quests, experiments, mindfulness, journal, inventory, reads, books, readingLogs, readingNotes, userAchievements, pushSubscriptions, appliedRequests, contactMessages, checkins, moods] as const;
