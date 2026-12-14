/* Estado do usuário e concessão de XP. Todo XP passa por grant(), que grava uma transação
   (auditoria). Nada aqui remove XP. */
import { and, eq, getTableColumns, sql, type SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import {
  buildContent, capReached, TRAILS, TRAIL_KEY, trailStatus, charInfo, earnedAchievements, itemsEarned, questStatus, MENTORS, isReturn, levelInfo, newAchievements, rpgDiff, xpAmount,
  DEFAULT_REMINDER, NEW_CHARACTER, type Character, type ActionResult, type Content, type ContentRow, type PriorityId, type SkillId, type UserState, type XpType
} from "@desenvolva/shared";
import { schema, type Db } from "../db";

const ms = (d: Date | null | undefined) => (d ? d.getTime() : null);
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

/* ---------- conteúdo ----------
   Cache em memória por isolate, validado por uma versão (última alteração + quantidade de itens)
   conferida no banco no máximo a cada 5 s. Assim uma edição no admin chega a todos em segundos,
   mesmo em outros isolates do Workers, sem ler a tabela inteira a cada pedido. */
let contentCache: { version: string; checkedAt: number; value: Content } | null = null;
export function invalidateContent() { contentCache = null; }
async function contentVersion(db: Db): Promise<string> {
  const [r] = await db.select({ v: sql<string>`coalesce(max(${schema.contentItems.updatedAt}), 'epoch')::text`, n: sql<number>`count(*)::int` }).from(schema.contentItems);
  return `${new Date(r?.v ?? 0).getTime() || 0}-${r?.n ?? 0}`;
}
export async function getContentVersioned(db: Db): Promise<{ value: Content; version: string }> {
  const now = Date.now();
  if (contentCache && now - contentCache.checkedAt < 5_000) return { value: contentCache.value, version: contentCache.version };
  const version = await contentVersion(db);
  if (contentCache && contentCache.version === version) { contentCache.checkedAt = now; return { value: contentCache.value, version }; }
  const rows = await db.select().from(schema.contentItems);
  const value = buildContent(rows.length ? (rows as unknown as ContentRow[]) : null);
  contentCache = { version, checkedAt: now, value };
  return { value, version };
}
export async function getContent(db: Db): Promise<Content> { return (await getContentVersioned(db)).value; }

/* ---------- perfil ---------- */
export async function ensureProfile(db: Db, user: { id: string; email: string | null }, adminEmails: string[] = []) {
  const isAdmin = !!user.email && adminEmails.includes(user.email.toLowerCase());
  await db.insert(schema.profiles).values({ id: user.id, email: user.email, isAdmin }).onConflictDoNothing();
  if (isAdmin) await db.update(schema.profiles).set({ isAdmin: true }).where(eq(schema.profiles.id, user.id));
}

/* ---------- estado completo ----------
   Tudo numa ida só ao banco: o perfil (com o personagem) e cada tabela do usuário como um
   json_agg numa subconsulta. Antes eram ~22 consultas em fila na mesma conexão. */
const S = schema;
const USER_ROWS = {
  learned: S.skillsLearned, thoughts: S.thoughtRecords, cardRows: S.cards, itemRows: S.userItems, equipRows: S.equipment,
  socketRows: S.sockets, bossRows: S.bosses, questRows: S.questProgress, xp: S.xpTransactions, comp: S.completions,
  qs: S.quests, exps: S.experiments, mind: S.mindfulness, jr: S.journal, inv: S.inventory, rd: S.reads, bk: S.books,
  rl: S.readingLogs, rn: S.readingNotes, ach: S.userAchievements, ck: S.checkins, md: S.moods
} as const;
type UserRows = { [K in keyof typeof USER_ROWS]: (typeof USER_ROWS)[K]["$inferSelect"][] };

/** Converte linhas de json_agg (nomes do banco, datas em texto) para o formato do drizzle. */
export function rowsFromJson<T extends PgTable>(table: T, raw: unknown): T["$inferSelect"][] {
  const arr = (typeof raw === "string" ? JSON.parse(raw) : raw ?? []) as Record<string, unknown>[];
  const cols = Object.entries(getTableColumns(table));
  return arr.map(r => {
    const o: Record<string, unknown> = {};
    for (const [key, col] of cols) {
      const v = r[col.name];
      o[key] = v == null ? null : col.columnType === "PgTimestamp" ? new Date(v as string) : v;
    }
    return o as T["$inferSelect"];
  });
}

async function selectState(db: Db, userId: string) {
  const agg = (t: PgTable) => sql`(select coalesce(json_agg(x), '[]'::json) from ${t} x where x.user_id = ${userId})`;
  const fields = Object.fromEntries(Object.entries(USER_ROWS).map(([k, t]) => [k, agg(t)]));
  const [r] = await db.select({ p: S.profiles, ch: S.characters, ...fields } as { p: typeof S.profiles; ch: typeof S.characters } & Record<keyof UserRows, SQL>)
    .from(S.profiles).leftJoin(S.characters, eq(S.characters.userId, S.profiles.id)).where(eq(S.profiles.id, userId));
  if (!r) return null;
  const rows = Object.fromEntries(Object.entries(USER_ROWS).map(([k, t]) => [k, rowsFromJson(t, (r as Record<string, unknown>)[k])])) as UserRows;
  return { p: r.p, ch: r.ch ?? undefined, rows };
}

export async function loadState(db: Db, userId: string): Promise<UserState> {
  let got = await selectState(db, userId);
  if (!got) throw new Error("perfil não encontrado");
  if (!got.p.booksSeeded || !got.ch) {
    // primeira vez: livros do catálogo e personagem novo (Aprendiz; todo o XP já ganho conta como XP de Aprendiz)
    if (!got.p.booksSeeded) {
      const content = await getContent(db);
      if (content.books.length) {
        await db.insert(S.books).values(content.books.map(b => ({ id: `${userId.slice(0, 8)}-${b.id}`, userId, catalogId: b.id, title: b.title, author: b.author, unit: b.unit, total: b.total, current: 0 }))).onConflictDoNothing();
      }
      await db.update(S.profiles).set({ booksSeeded: true }).where(eq(S.profiles.id, userId));
    }
    if (!got.ch) await db.insert(S.characters).values({ userId }).onConflictDoNothing();
    got = (await selectState(db, userId))!;
  }
  const { p, ch } = got;
  const { learned, thoughts, cardRows, itemRows, equipRows, socketRows, bossRows, questRows, xp, comp, qs, exps, mind, jr, inv, rd, bk, rl, rn, ach, ck, md } = got.rows;
  const st: UserState = {
    profile: {
      id: p.id, name: p.name, email: p.email, priorities: p.priorities as PriorityId[], frequency: p.frequency, difficulty: p.difficulty,
      xpConfig: { ...Object.fromEntries(Object.entries((await getContent(db)).xpTypes).map(([k, v]) => [k, v.xp])), ...p.xpConfig } as UserState["profile"]["xpConfig"], favorites: p.favorites, timezone: p.timezone, onboarded: p.onboarded,
      tourDone: p.tourDone, isAdmin: p.isAdmin, maxLevel: p.maxLevel, reroll: p.reroll, createdAt: p.createdAt.getTime(),
      reminder: { ...DEFAULT_REMINDER, ...p.reminder }, rpgHidden: p.rpgHidden,
      consentAt: p.consentAt?.getTime() ?? null, consentVersion: p.consentVersion ?? null
    },
    xp: xp.sort((a, b) => a.ts.getTime() - b.ts.getTime()).map(t => ({ id: t.id, ts: t.ts.getTime(), amount: t.amount, type: t.type as XpType, label: t.label, src: t.src, ref: t.ref, skills: t.skills as SkillId[] })),
    completions: comp.map(c => ({ id: c.id, ts: c.ts.getTime(), activityId: c.activityId, note: c.note, safety: c.safety, repeat: c.repeat })),
    quests: qs.map(q => ({ activityId: q.activityId, status: q.status as "active" | "later", ts: q.ts.getTime() })),
    experiments: exps.map(e => ({
      id: e.id, ts: e.ts.getTime(), status: e.status as "planejado" | "concluido", situation: e.situation, prediction: e.prediction,
      beliefBefore: e.beliefBefore, useBelief: e.useBelief, safety: e.safety, tryBehavior: e.tryBehavior, plan: e.plan, diff: e.diff,
      doneTs: ms(e.doneAt), facts: e.facts, interp: e.interp, happened: e.happened as UserState["experiments"][number]["happened"],
      beliefAfter: e.beliefAfter, learning: e.learning, safetyDropped: e.safetyDropped, planDay: e.planDay ?? null
    })),
    mindfulness: mind.map(m => ({ id: m.id, ts: m.ts.getTime(), practiceId: m.practiceId, plannedSecs: m.plannedSecs, secs: m.secs, note: m.note })),
    journal: jr.map(j => ({ id: j.id, ts: j.ts.getTime(), kind: j.kind as "diario" | "reflexao", prompt: j.prompt, text: j.text, selfEsteem: j.selfEsteem, confidence: j.confidence })),
    inventory: inv.map(i => ({ id: i.id, ts: i.ts.getTime(), category: i.category, text: i.text })),
    reads: Object.fromEntries(rd.map(r => [r.contentId, r.ts.getTime()])),
    books: bk.map(b => ({ id: b.id, catalogId: b.catalogId, title: b.title, author: b.author, unit: b.unit, total: b.total, current: b.current })),
    readingLogs: rl.map(r => ({ id: r.id, ts: r.ts.getTime(), bookId: r.bookId, from: r.from, to: r.to })),
    readingNotes: rn.map(r => ({ id: r.id, ts: r.ts.getTime(), bookId: r.bookId, kind: r.kind as "nota" | "conceito" | "reflexao", text: r.text, activityId: r.activityId })),
    achievements: Object.fromEntries(ach.map(a => [a.achievementId, a.ts.getTime()])),
    moods: md.sort((a, b) => a.ts.getTime() - b.ts.getTime()).map(m => ({ id: m.id, ts: m.ts.getTime(), anxiety: m.anxiety, mood: m.mood })),
    checkins: ck.sort((a, b) => a.ts.getTime() - b.ts.getTime()).map(c => ({ id: c.id, ts: c.ts.getTime(), score: c.score })),
    rpg: { character: toCharacter(ch), skills: Object.fromEntries(learned.map(l => [l.skillId, l.tier])),
      thoughts: thoughts.sort((a, b) => a.ts.getTime() - b.ts.getTime()).map(t => ({ id: t.id, ts: t.ts.getTime(), monsterId: t.monsterId, thought: t.thought, response: t.response, kind: t.kind as "visao" | "acao" | "nada" })),
      cards: Object.fromEntries(cardRows.map(c => [c.monsterId, c.thoughtId])),
      items: Object.fromEntries(itemRows.map(i => [i.itemId, i.ts.getTime()])),
      equipment: Object.fromEntries(equipRows.map(e => [e.slot, e.itemId])),
      sockets: Object.fromEntries(socketRows.map(x => [`${x.itemId}:${x.idx}`, x.monsterId])),
      bosses: bossRows.sort((a, b) => a.ts.getTime() - b.ts.getTime()).map(b => ({ id: b.id, ts: b.ts.getTime(), region: b.region, title: b.title, steps: b.steps, defeatedTs: ms(b.defeatedAt) })),
      quests: Object.fromEntries(questRows.filter(q => !q.mentorId.startsWith(TRAIL_KEY)).map(q => [q.mentorId, { startedTs: q.startedAt.getTime(), doneTs: ms(q.doneAt) }]))
    },
    trails: Object.fromEntries(questRows.filter(q => q.mentorId.startsWith(TRAIL_KEY)).map(q => [q.mentorId, { startedTs: q.startedAt.getTime(), activeTs: ms(q.activeAt), pausedTs: ms(q.pausedAt), doneTs: ms(q.doneAt) }]))
  };
  await persistDerived(db, userId, st);
  return st;
}

/** Marca o que já foi cumprido e fica para sempre: missões de mentores e itens ganhos
   (inclusive por registros antigos). Atualiza `st` no lugar. */
async function persistDerived(db: Db, userId: string, st: UserState) {
  for (const m of MENTORS) {
    const q = st.rpg.quests[m.id];
    if (q && !q.doneTs && questStatus(st, m, q).done) {
      const now = new Date();
      await db.update(S.questProgress).set({ doneAt: now }).where(and(eq(S.questProgress.userId, userId), eq(S.questProgress.mentorId, m.id)));
      q.doneTs = now.getTime();
    }
  }
  for (const t of TRAILS) {
    const p = st.trails?.[TRAIL_KEY + t.id];
    if (p && !p.doneTs && trailStatus(st, t, p).done) {
      const now = new Date();
      await db.update(S.questProgress).set({ doneAt: now }).where(and(eq(S.questProgress.userId, userId), eq(S.questProgress.mentorId, TRAIL_KEY + t.id)));
      p.doneTs = now.getTime();
    }
  }
  const fresh = itemsEarned(st, rpgExtras(st)).filter(id => !st.rpg.items[id]);
  if (fresh.length) {
    const now = new Date();
    await db.insert(S.userItems).values(fresh.map(itemId => ({ userId, itemId, ts: now }))).onConflictDoNothing();
    for (const id of fresh) st.rpg.items[id] = now.getTime();
  }
}

/** Conquistas da fase de chefes e mentores (preenchido quando existirem). */
function rpgExtras(st: UserState): { bosses?: string[]; quests?: string[] } {
  return {
    bosses: [...new Set(st.rpg.bosses.filter(b => b.defeatedTs).map(b => b.region))],
    quests: Object.entries(st.rpg.quests).filter(([, q]) => q.doneTs).map(([id]) => id)
  };
}

function toCharacter(ch: typeof schema.characters.$inferSelect | undefined): Character {
  if (!ch) return NEW_CHARACTER();
  return { classId: ch.classId, classXpBase: ch.classXpBase, classAt: ch.classAt.getTime(), firstClassId: ch.firstClassId, firstClassLevel: ch.firstClassLevel, repickUsed: ch.repickUsed };
}

/* ---------- ações com XP ---------- */
export interface ActionCtx {
  db: Db; userId: string; state: UserState; content: Content; now: Date;
  grant: (type: XpType, label: string, src: string, ref: string, skills: SkillId[]) => Promise<number>;
  capped: (src: string) => boolean;
}

/** Executa uma ação: concede XP, depois avalia conquistas e nível. */
/** at: hora em que a ação aconteceu no aparelho (fila offline). Sem ela, vale a hora do servidor. */
export async function runAction(db: Db, userId: string, at: Date | null, fn: (ctx: ActionCtx) => Promise<string | void>): Promise<ActionResult> {
  const content = await getContent(db);
  const state = await loadState(db, userId);
  const now = at ?? new Date();
  const returning = isReturn(state, now.getTime());
  const rpgBefore = charInfo(state);
  const itemsBefore = { ...state.rpg.items };
  let xp = 0;
  const ctx: ActionCtx = {
    db, userId, state, content, now,
    capped: src => capReached(state, src, now.getTime()),
    grant: async (type, label, src, ref, skills) => {
      const amount = xpAmount(state, type, content);
      const row = { id: newId(), userId, ts: now, amount, type, label: label.slice(0, 200), src, ref, skills };
      await db.insert(schema.xpTransactions).values(row);
      state.xp.push({ ...row, ts: now.getTime() });
      xp += amount;
      return amount;
    }
  };
  const id = (await fn(ctx)) || undefined;
  const { state: after, ...res } = await finalize(db, userId, content, returning && xp > 0 ? ["return"] : []);
  return { ...res, xp, id, rpg: rpgDiff(rpgBefore, charInfo(after), { before: itemsBefore, after: after.rpg.items }), state: after };
}

export async function finalize(db: Db, userId: string, content: Content, extra: string[] = []) {
  const after = await loadState(db, userId);
  const earned = [...new Set([...earnedAchievements(after, content), ...extra])];
  const fresh = newAchievements(after.achievements, earned, content.achievements);
  const at = new Date();
  if (fresh.length) await db.insert(schema.userAchievements).values(fresh.map(a => ({ userId, achievementId: a.id, ts: at }))).onConflictDoNothing();
  const lv = levelInfo(after, content.levels).n;
  let levelUp: number | null = null;
  if (lv > after.profile.maxLevel) {
    await db.update(schema.profiles).set({ maxLevel: lv }).where(eq(schema.profiles.id, userId));
    after.profile.maxLevel = lv;
    levelUp = lv;
  }
  // conquistas novas podem liberar itens: guarda já nesta ação, sem recarregar tudo
  if (fresh.length) {
    for (const a of fresh) after.achievements[a.id] = at.getTime();
    await persistDerived(db, userId, after);
  }
  return { achievements: fresh, levelUp, state: after };
}

/** Apaga todos os dados da pessoa numa transação: ou sai tudo, ou nada (nunca fica uma parte). */
export async function deleteUserData(db: Db, userId: string) {
  await db.transaction(async tx => {
    for (const t of schema.userTables) await tx.delete(t).where(eq((t as typeof schema.completions).userId, userId));
    await tx.delete(schema.profiles).where(eq(schema.profiles.id, userId));
  });
}

export const ownRow = <T extends { id: unknown; userId: unknown }>(t: T, id: string, userId: string) =>
  and(eq((t as unknown as typeof schema.completions).id, id), eq((t as unknown as typeof schema.completions).userId, userId));
