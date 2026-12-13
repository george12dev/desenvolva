/* Personagem (RPG): classe, habilidades, pensamentos, cartas, equipamento, chefes e mentores. */
import { HTTPException } from "hono/http-exception";
import { and, eq } from "drizzle-orm";
import { classInput, charInfo, CLASS_BY_ID, SKILL_BY_ID, skillTree, MONSTER_BY_ID, thoughtInput, cardInput, ITEM_BY_ID, EQUIP_SLOTS, equipInput, socketInput, bossInput, bossStepInput, MENTOR_BY_ID, mentorsFor } from "@desenvolva/shared";
import { schema } from "../db";
import { loadState, newId, ownRow, runAction } from "../services/game";
import { finishExp } from "./practice";
import { body, uid, clientNow, type Api, type Kit } from "./kit";

export function rpgRoutes(app: Api, _kit: Kit) {
  /* ---------- personagem (RPG) ---------- */
  /** Escolhe a classe ao sair de Aprendiz (nível 10 de Aprendiz). Não há segunda classe nova:
      quem já tinha uma continua com ela, mas ninguém avança de novo. */
  app.post("/v1/rpg/class", async c => {
    const { classId } = await body(c, classInput);
    const st = await loadState(c.var.db, uid(c));
    const info = charInfo(st);
    const target = CLASS_BY_ID[classId];
    if (!target || target.parent !== info.cls.id) throw new HTTPException(422, { message: "Esta classe não está disponível a partir da sua." });
    if (!info.canAdvance) throw new HTTPException(409, { message: info.cls.tier === 0 ? `Continue praticando: a escolha de classe abre no Nível ${info.classOpensAt}.` : "Sua classe já está escolhida." });
    const now = new Date();
    await c.var.db.update(schema.characters).set({
      classId: target.id, classXpBase: info.total, classAt: now,
      ...(info.cls.tier === 1 ? { firstClassId: info.cls.id, firstClassLevel: info.job.n } : {})
    }).where(eq(schema.characters.userId, uid(c)));
    return c.json({ ok: true, classId: target.id });
  });
  /** Reescolha única da primeira classe, nos primeiros 7 dias. O XP de classe é mantido. */
  app.post("/v1/rpg/class/repick", async c => {
    const { classId } = await body(c, classInput);
    const info = charInfo(await loadState(c.var.db, uid(c)));
    const target = CLASS_BY_ID[classId];
    if (!info.canRepick) throw new HTTPException(409, { message: "A reescolha só vale uma vez, nos primeiros 7 dias da primeira classe." });
    if (!target || target.tier !== 1 || target.id === info.cls.id) throw new HTTPException(422, { message: "Escolha outra primeira classe." });
    await c.var.db.update(schema.characters).set({ classId: target.id, repickUsed: true }).where(eq(schema.characters.userId, uid(c)));
    return c.json({ ok: true, classId: target.id });
  });

  /** Desbloqueia ou aprofunda uma habilidade com 1 ponto. Aprofundar pede uso real da técnica. */
  app.post("/v1/rpg/skills/:id", async c => {
    const id = c.req.param("id");
    if (!SKILL_BY_ID[id]) throw new HTTPException(404, { message: "Habilidade não encontrada" });
    const st = await loadState(c.var.db, uid(c));
    const info = charInfo(st);
    const v = skillTree(st, st.rpg.skills, info.pointsFree).find(x => x.skill.id === id)!;
    if (v.tier >= 3) throw new HTTPException(409, { message: "Esta habilidade já está no máximo." });
    if (!info.pointsFree) throw new HTTPException(409, { message: "Sem pontos livres agora. Cada nível de classe dá mais um." });
    if (!v.canBuy) throw new HTTPException(409, { message: "Pratique esta técnica mais algumas vezes para aprofundar." });
    await c.var.db.insert(schema.skillsLearned).values({ userId: uid(c), skillId: id, tier: v.tier + 1 })
      .onConflictDoUpdate({ target: [schema.skillsLearned.userId, schema.skillsLearned.skillId], set: { tier: v.tier + 1, ts: new Date() } });
    return c.json({ ok: true, tier: v.tier + 1 });
  });

  /** Registrar pensamento e responder. O monstro é opcional (monsterId ""): sem ele, é um pensamento livre,
      com o mesmo XP e sem carta. A primeira vitória sobre cada monstro dá a carta. */
  app.post("/v1/rpg/thoughts", async c => {
    const t = await body(c, thoughtInput);
    const m = t.monsterId ? MONSTER_BY_ID[t.monsterId] : undefined;
    if (t.monsterId && !m) throw new HTTPException(404, { message: "Monstro não encontrado" });
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      const capped = x.capped("thought");
      await x.db.insert(schema.thoughtRecords).values({ ...t, id, userId: x.userId, ts: x.now });
      if (m && !x.state.rpg.cards[m.id]) await x.db.insert(schema.cards).values({ userId: x.userId, monsterId: m.id, thoughtId: id }).onConflictDoNothing();
      if (!capped) await x.grant("reflexao", m ? `Pensamento nomeado: ${m.name}` : "Pensamento registrado", "thought", id, ["autonomia", "mindful"]);
      return id;
    }));
  });
  app.delete("/v1/rpg/thoughts/:id", async c => {
    const id = c.req.param("id"), u = uid(c), db = c.var.db;
    const [rec] = await db.select().from(schema.thoughtRecords).where(ownRow(schema.thoughtRecords, id, u));
    if (!rec) return c.json({ ok: true });
    await db.delete(schema.thoughtRecords).where(ownRow(schema.thoughtRecords, id, u));
    // a carta passa para a resposta mais recente que sobrou (ou some, se não sobrou nenhuma)
    const [card] = await db.select().from(schema.cards).where(and(eq(schema.cards.userId, u), eq(schema.cards.monsterId, rec.monsterId)));
    if (card?.thoughtId === id) {
      const rest = (await db.select().from(schema.thoughtRecords).where(and(eq(schema.thoughtRecords.userId, u), eq(schema.thoughtRecords.monsterId, rec.monsterId)))).sort((a, b) => b.ts.getTime() - a.ts.getTime());
      if (rest[0]) await db.update(schema.cards).set({ thoughtId: rest[0].id }).where(and(eq(schema.cards.userId, u), eq(schema.cards.monsterId, rec.monsterId)));
      else await db.delete(schema.cards).where(and(eq(schema.cards.userId, u), eq(schema.cards.monsterId, rec.monsterId)));
    }
    return c.json({ ok: true });
  });
  /** Escolhe qual resposta fica na carta do monstro. */
  app.put("/v1/rpg/cards/:monsterId", async c => {
    const { thoughtId } = await body(c, cardInput);
    const monsterId = c.req.param("monsterId"), u = uid(c);
    const [rec] = await c.var.db.select().from(schema.thoughtRecords).where(ownRow(schema.thoughtRecords, thoughtId, u));
    if (!rec || rec.monsterId !== monsterId) throw new HTTPException(404, { message: "Registro não encontrado para este monstro" });
    await c.var.db.insert(schema.cards).values({ userId: u, monsterId, thoughtId })
      .onConflictDoUpdate({ target: [schema.cards.userId, schema.cards.monsterId], set: { thoughtId } });
    return c.json({ ok: true });
  });

  /** Equipa (ou tira) um item num espaço. O item precisa ter sido ganho e combinar com o espaço. */
  app.put("/v1/rpg/equipment", async c => {
    const { slot, itemId } = await body(c, equipInput);
    const u = uid(c), db = c.var.db;
    if (!itemId) {
      await db.delete(schema.equipment).where(and(eq(schema.equipment.userId, u), eq(schema.equipment.slot, slot)));
      return c.json({ ok: true });
    }
    const st = await loadState(db, u);
    const item = ITEM_BY_ID[itemId];
    if (!item || !st.rpg.items[itemId]) throw new HTTPException(404, { message: "Você ainda não tem este item." });
    if (EQUIP_SLOTS.find(s => s.id === slot)!.slot !== item.slot) throw new HTTPException(422, { message: "Este item não vai neste espaço." });
    // o mesmo item não fica em dois espaços ao mesmo tempo
    await db.delete(schema.equipment).where(and(eq(schema.equipment.userId, u), eq(schema.equipment.itemId, itemId)));
    await db.insert(schema.equipment).values({ userId: u, slot, itemId })
      .onConflictDoUpdate({ target: [schema.equipment.userId, schema.equipment.slot], set: { itemId } });
    return c.json({ ok: true });
  });
  /** Encaixa (ou tira) uma carta num item. Cada carta fica em um encaixe por vez. */
  app.put("/v1/rpg/sockets", async c => {
    const { itemId, index, monsterId } = await body(c, socketInput);
    const u = uid(c), db = c.var.db;
    const st = await loadState(db, u);
    const item = ITEM_BY_ID[itemId];
    if (!item || !st.rpg.items[itemId]) throw new HTTPException(404, { message: "Você ainda não tem este item." });
    if (index >= item.sockets) throw new HTTPException(422, { message: "Este item não tem esse encaixe." });
    const where = and(eq(schema.sockets.userId, u), eq(schema.sockets.itemId, itemId), eq(schema.sockets.idx, index));
    if (!monsterId) { await db.delete(schema.sockets).where(where); return c.json({ ok: true }); }
    if (!st.rpg.cards[monsterId]) throw new HTTPException(404, { message: "Você ainda não tem esta carta." });
    await db.delete(schema.sockets).where(and(eq(schema.sockets.userId, u), eq(schema.sockets.monsterId, monsterId)));
    await db.insert(schema.sockets).values({ userId: u, itemId, idx: index, monsterId })
      .onConflictDoUpdate({ target: [schema.sockets.userId, schema.sockets.itemId, schema.sockets.idx], set: { monsterId } });
    return c.json({ ok: true });
  });

  /** Escolhe um chefe: uma situação real sua, com uma escada de 3 a 5 degraus. */
  app.post("/v1/rpg/bosses", async c => {
    const b = await body(c, bossInput);
    const id = newId();
    await c.var.db.insert(schema.bosses).values({ id, userId: uid(c), ts: new Date(), region: b.region, title: b.title, steps: b.steps.map(text => ({ text, doneTs: null, experimentId: null })) });
    return c.json({ ok: true, id });
  });
  /** Enfrenta um degrau: tentar e registrar vira um experimento concluído. A vida do chefe cai um degrau.
      Dá para enfrentar o mesmo degrau de novo, quando quiser. */
  app.post("/v1/rpg/bosses/:id/steps/:i", async c => {
    const r = await body(c, bossStepInput);
    const id = c.req.param("id"), i = Number(c.req.param("i"));
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const b = x.state.rpg.bosses.find(b => b.id === id);
      if (!b) throw new HTTPException(404, { message: "Chefe não encontrado" });
      const step = Number.isInteger(i) ? b.steps[i] : undefined;
      if (!step) throw new HTTPException(404, { message: "Degrau não encontrado" });
      const expId = newId();
      await x.db.insert(schema.experiments).values({
        id: expId, userId: x.userId, ts: x.now, status: "concluido", doneAt: x.now, situation: step.text.slice(0, 200),
        prediction: r.prediction, useBelief: false, tryBehavior: step.text.slice(0, 300), plan: `Degrau do chefe: ${b.title}`.slice(0, 2000),
        facts: r.facts, learning: r.learning, safetyDropped: r.safetyDropped
      });
      await x.grant("reflexao", "Experimento planejado", "exp", expId, ["autonomia", "confianca"]);
      await finishExp(x, expId, step.text, r);
      const steps = b.steps.map((s, k) => k === i ? { ...s, doneTs: s.doneTs ?? x.now.getTime(), experimentId: expId } : s);
      const defeated = b.defeatedTs ? new Date(b.defeatedTs) : steps.every(s => s.doneTs) ? x.now : null;
      await x.db.update(schema.bosses).set({ steps, defeatedAt: defeated }).where(ownRow(schema.bosses, id, x.userId));
      return expId;
    }));
  });
  /** Desiste de um chefe. Itens e experimentos ganhos ficam. */
  app.delete("/v1/rpg/bosses/:id", async c => {
    await c.var.db.delete(schema.bosses).where(ownRow(schema.bosses, c.req.param("id"), uid(c)));
    return c.json({ ok: true });
  });
  /** Aceita a cadeia de missões de um mentor (sem prazo; conta a partir de agora). */
  app.post("/v1/rpg/quests/:mentorId", async c => {
    const m = MENTOR_BY_ID[c.req.param("mentorId")];
    if (!m) throw new HTTPException(404, { message: "Mentor não encontrado" });
    if (m.kind === "classe" && mentorsFor(charInfo(await loadState(c.var.db, uid(c))).cls).master?.id !== m.id)
      throw new HTTPException(403, { message: "Este mestre treina outra classe." });
    await c.var.db.insert(schema.questProgress).values({ userId: uid(c), mentorId: m.id, startedAt: new Date() }).onConflictDoNothing();
    return c.json({ ok: true });
  });
}
