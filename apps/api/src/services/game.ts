/* Estado do usuário e concessão de XP. Todo XP passa por grant(), que grava uma transação
   (auditoria). Nada aqui remove XP. */
import { and, eq, sql } from "drizzle-orm";
import {
  buildContent, capReached, charInfo, earnedAchievements, itemsEarned, questStatus, MENTORS, isReturn, levelInfo, newAchievements, rpgDiff, xpAmount,
  DEFAULT_REMINDER, NEW_CHARACTER, type Character, type ActionResult, type Content, type ContentRow, type SkillId, type UserState, type XpType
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

/* ---------- estado completo ---------- */
export async function loadState(db: Db, userId: string): Promise<UserState> {
  const S = schema;
  const [p] = await db.select().from(S.profiles).where(eq(S.profiles.id, userId));
  if (!p) throw new Error("perfil não encontrado");
  if (!p.booksSeeded) {
    const content = await getContent(db);
    if (content.books.length) {
      await db.insert(S.books).values(content.books.map(b => ({ id: `${userId.slice(0, 8)}-${b.id}`, userId, catalogId: b.id, title: b.title, author: b.author, unit: b.unit, total: b.total, current: 0 }))).onConflictDoNothing();
    }
    await db.update(S.profiles).set({ booksSeeded: true }).where(eq(S.profiles.id, userId));
  }
  let [ch] = await db.select().from(S.characters).where(eq(S.characters.userId, userId));
  if (!ch) {
    // personagem novo: começa como Aprendiz, e todo o XP já ganho conta como XP de Aprendiz
    await db.insert(S.characters).values({ userId }).onConflictDoNothing();
    [ch] = await db.select().from(S.characters).where(eq(S.characters.userId, userId));
  }
  const [learned, thoughts, cardRows, itemRows, equipRows, socketRows, bossRows, questRows] = await Promise.all([
    db.select().from(S.skillsLearned).where(eq(S.skillsLearned.userId, userId)),
    db.select().from(S.thoughtRecords).where(eq(S.thoughtRecords.userId, userId)),
    db.select().from(S.cards).where(eq(S.cards.userId, userId)),
    db.select().from(S.userItems).where(eq(S.userItems.userId, userId)),
    db.select().from(S.equipment).where(eq(S.equipment.userId, userId)),
    db.select().from(S.sockets).where(eq(S.sockets.userId, userId)),
    db.select().from(S.bosses).where(eq(S.bosses.userId, userId)),
    db.select().from(S.questProgress).where(eq(S.questProgress.userId, userId))
  ]);
  const by = <T extends { userId: unknown }>(t: T) => eq((t as unknown as { userId: typeof S.xpTransactions.userId }).userId, userId);
  const [xp, comp, qs, exps, mind, jr, inv, rd, bk, rl, rn, ach] = await Promise.all([
    db.select().from(S.xpTransactions).where(by(S.xpTransactions)),
    db.select().from(S.completions).where(by(S.completions)),
    db.select().from(S.quests).where(by(S.quests)),
    db.select().from(S.experiments).where(by(S.experiments)),
    db.select().from(S.mindfulness).where(by(S.mindfulness)),
    db.select().from(S.journal).where(by(S.journal)),
    db.select().from(S.inventory).where(by(S.inventory)),
    db.select().from(S.reads).where(by(S.reads)),
    db.select().from(S.books).where(by(S.books)),
    db.select().from(S.readingLogs).where(by(S.readingLogs)),
    db.select().from(S.readingNotes).where(by(S.readingNotes)),
    db.select().from(S.userAchievements).where(by(S.userAchievements))
  ]);
  const st: UserState = {
    profile: {
      id: p.id, name: p.name, email: p.email, priorities: p.priorities as SkillId[], frequency: p.frequency, difficulty: p.difficulty,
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
      beliefAfter: e.beliefAfter, learning: e.learning, safetyDropped: e.safetyDropped
    })),
    mindfulness: mind.map(m => ({ id: m.id, ts: m.ts.getTime(), practiceId: m.practiceId, plannedSecs: m.plannedSecs, secs: m.secs, note: m.note })),
    journal: jr.map(j => ({ id: j.id, ts: j.ts.getTime(), kind: j.kind as "diario" | "reflexao", prompt: j.prompt, text: j.text, selfEsteem: j.selfEsteem, confidence: j.confidence })),
    inventory: inv.map(i => ({ id: i.id, ts: i.ts.getTime(), category: i.category, text: i.text })),
    reads: Object.fromEntries(rd.map(r => [r.contentId, r.ts.getTime()])),
    books: bk.map(b => ({ id: b.id, catalogId: b.catalogId, title: b.title, author: b.author, unit: b.unit, total: b.total, current: b.current })),
    readingLogs: rl.map(r => ({ id: r.id, ts: r.ts.getTime(), bookId: r.bookId, from: r.from, to: r.to })),
    readingNotes: rn.map(r => ({ id: r.id, ts: r.ts.getTime(), bookId: r.bookId, kind: r.kind as "nota" | "conceito" | "reflexao", text: r.text, activityId: r.activityId })),
    achievements: Object.fromEntries(ach.map(a => [a.achievementId, a.ts.getTime()])),
    rpg: { character: toCharacter(ch), skills: Object.fromEntries(learned.map(l => [l.skillId, l.tier])),
      thoughts: thoughts.sort((a, b) => a.ts.getTime() - b.ts.getTime()).map(t => ({ id: t.id, ts: t.ts.getTime(), monsterId: t.monsterId, thought: t.thought, response: t.response, kind: t.kind as "visao" | "acao" | "nada" })),
      cards: Object.fromEntries(cardRows.map(c => [c.monsterId, c.thoughtId])),
      items: Object.fromEntries(itemRows.map(i => [i.itemId, i.ts.getTime()])),
      equipment: Object.fromEntries(equipRows.map(e => [e.slot, e.itemId])),
      sockets: Object.fromEntries(socketRows.map(x => [`${x.itemId}:${x.idx}`, x.monsterId])),
      bosses: bossRows.sort((a, b) => a.ts.getTime() - b.ts.getTime()).map(b => ({ id: b.id, ts: b.ts.getTime(), region: b.region, title: b.title, steps: b.steps, defeatedTs: ms(b.defeatedAt) })),
      quests: Object.fromEntries(questRows.map(q => [q.mentorId, { startedTs: q.startedAt.getTime(), doneTs: ms(q.doneAt) }]))
    }
  };
  // missões de mentores cumpridas ficam marcadas para sempre
  for (const m of MENTORS) {
    const q = st.rpg.quests[m.id];
    if (q && !q.doneTs && questStatus(st, m, q).done) {
      const now = new Date();
      await db.update(S.questProgress).set({ doneAt: now }).where(and(eq(S.questProgress.userId, userId), eq(S.questProgress.mentorId, m.id)));
      q.doneTs = now.getTime();
    }
  }
  // itens cuja condição já foi cumprida (inclusive por registros antigos) passam a ser guardados para sempre
  const fresh = itemsEarned(st, rpgExtras(st)).filter(id => !st.rpg.items[id]);
  if (fresh.length) {
    const now = new Date();
    await db.insert(S.userItems).values(fresh.map(itemId => ({ userId, itemId, ts: now }))).onConflictDoNothing();
    for (const id of fresh) st.rpg.items[id] = now.getTime();
  }
  return st;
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
  return { ...res, xp, id, rpg: rpgDiff(rpgBefore, charInfo(after), { before: itemsBefore, after: after.rpg.items }) };
}

export async function finalize(db: Db, userId: string, content: Content, extra: string[] = []) {
  let after = await loadState(db, userId);
  const earned = [...new Set([...earnedAchievements(after, content), ...extra])];
  const fresh = newAchievements(after.achievements, earned, content.achievements);
  if (fresh.length) await db.insert(schema.userAchievements).values(fresh.map(a => ({ userId, achievementId: a.id }))).onConflictDoNothing();
  const lv = levelInfo(after, content.levels).n;
  let levelUp: number | null = null;
  if (lv > after.profile.maxLevel) {
    await db.update(schema.profiles).set({ maxLevel: lv }).where(eq(schema.profiles.id, userId));
    levelUp = lv;
  }
  // conquistas novas podem liberar itens: recarrega para guardá-los já nesta ação
  if (fresh.length) after = await loadState(db, userId);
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
