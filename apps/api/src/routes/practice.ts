/* Práticas que dão XP: missões, laboratório, mindfulness, diário, inventário, leituras e livros. */
import { HTTPException } from "hono/http-exception";
import { and, eq } from "drizzle-orm";
import { bookInput, bookPatchInput, checkinInput, completeInput, experimentFullInput, experimentPlanInput, experimentResultInput, inventoryInput, journalInput, mindInput, moodInput, MOOD_DAY_MAX, dayKey, noteInput, questInput, readingLogInput } from "@desenvolva/shared";
import { schema } from "../db";
import { newId, ownRow, runAction, type ActionCtx } from "../services/game";
import { body, uid, clientNow, type Api, type Kit } from "./kit";

/** Concluir um experimento: XP do experimento, do aprendizado e de largar um comportamento de segurança. */
export async function finishExp(x: ActionCtx, id: string, situation: string, r: { learning: string; safetyDropped: boolean }) {
  await x.grant("experimento", "Experimento: " + situation, "exp", id, ["confianca", "coragem", "autonomia"]);
  if (r.learning) await x.grant("aprendizado", "Aprendizado do experimento", "exp", id, ["autonomia", "mindful"]);
  if (r.safetyDropped) await x.grant("seguranca", "Comportamento de segurança reduzido", "exp", id, ["atencao", "coragem"]);
}

export function practiceRoutes(app: Api, _kit: Kit) {
  /* ---------- missões ---------- */
  app.post("/v1/activities/:id/complete", async c => {
    const input = await body(c, completeInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const a = x.content.activities.find(a => a.id === c.req.param("id"));
      if (!a) throw new HTTPException(404, { message: "Atividade não encontrada" });
      await x.grant(a.type, a.name, "act", a.id, a.skills);
      if (input.note) await x.grant("aprendizado", "Aprendizado: " + a.name, "act", a.id, a.skills);
      if (input.safety && a.safety) await x.grant("seguranca", "Menos escudo: " + a.name, "act", a.id, ["atencao", ...a.skills.filter(s => s !== "atencao")]);
      const id = newId();
      await x.db.insert(schema.completions).values({ id, userId: x.userId, ts: x.now, activityId: a.id, note: input.note, safety: input.safety && !!a.safety, repeat: input.repeat });
      await x.db.delete(schema.quests).where(and(eq(schema.quests.userId, x.userId), eq(schema.quests.activityId, a.id)));
      return id;
    }));
  });

  app.put("/v1/quests/:id", async c => {
    const { status } = await body(c, questInput);
    const activityId = c.req.param("id");
    await c.var.db.insert(schema.quests).values({ userId: uid(c), activityId, status, ts: new Date() })
      .onConflictDoUpdate({ target: [schema.quests.userId, schema.quests.activityId], set: { status, ts: new Date() } });
    return c.json({ ok: true });
  });
  app.delete("/v1/quests/:id", async c => {
    await c.var.db.delete(schema.quests).where(and(eq(schema.quests.userId, uid(c)), eq(schema.quests.activityId, c.req.param("id"))));
    return c.json({ ok: true });
  });

  /* ---------- laboratório ---------- */

  app.post("/v1/experiments", async c => {
    const e = await body(c, experimentPlanInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      await x.db.insert(schema.experiments).values({ ...e, beliefBefore: e.useBelief ? e.beliefBefore : null, id, userId: x.userId, ts: x.now, status: "planejado" });
      await x.grant("reflexao", "Experimento planejado", "exp", id, ["autonomia", "confianca"]);
      return id;
    }));
  });

  /** Pergunta da quinzena. Nunca rende XP. Responder de novo no mesmo dia corrige a resposta, sem duplicar. */
  app.post("/v1/checkins", async c => {
    const { score } = await body(c, checkinInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const recent = x.state.checkins.filter(k => x.now.getTime() - k.ts < 864e5).sort((a, b) => b.ts - a.ts)[0];
      if (recent) {
        await x.db.update(schema.checkins).set({ score }).where(and(eq(schema.checkins.userId, x.userId), eq(schema.checkins.id, recent.id)));
        return recent.id;
      }
      const id = newId();
      await x.db.insert(schema.checkins).values({ id, userId: x.userId, ts: x.now, score });
      return id;
    }));
  });

  /** Como estou agora. Nunca rende XP. Até MOOD_DAY_MAX registros por dia. */
  app.post("/v1/moods", async c => {
    const m = await body(c, moodInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const tz = x.state.profile.timezone, today = dayKey(x.now.getTime(), tz);
      if ((x.state.moods ?? []).filter(k => dayKey(k.ts, tz) === today).length >= MOOD_DAY_MAX) throw new HTTPException(429, { message: "Já são muitos registros hoje. Amanhã tem mais espaço." });
      const id = newId();
      await x.db.insert(schema.moods).values({ id, userId: x.userId, ts: x.now, anxiety: m.anxiety, mood: m.mood });
      return id;
    }));
  });

  /** Planeja e conclui de uma vez (fluxo "já fiz, registrar agora"). */
  app.post("/v1/experiments/complete", async c => {
    const e = await body(c, experimentFullInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      await x.db.insert(schema.experiments).values({ ...e, beliefBefore: e.useBelief ? e.beliefBefore : null, beliefAfter: e.useBelief ? e.beliefAfter : null, id, userId: x.userId, ts: x.now, status: "concluido", doneAt: x.now });
      await x.grant("reflexao", "Experimento planejado", "exp", id, ["autonomia", "confianca"]);
      await finishExp(x, id, e.situation, e);
      return id;
    }));
  });

  app.post("/v1/experiments/:id/result", async c => {
    const r = await body(c, experimentResultInput);
    const id = c.req.param("id");
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const e = x.state.experiments.find(e => e.id === id);
      if (!e) throw new HTTPException(404, { message: "Experimento não encontrado" });
      if (e.status === "concluido") throw new HTTPException(409, { message: "Este experimento já foi concluído" });
      await x.db.update(schema.experiments).set({ ...r, beliefAfter: e.useBelief ? r.beliefAfter : null, status: "concluido", doneAt: x.now }).where(ownRow(schema.experiments, id, x.userId));
      await finishExp(x, id, e.situation, r);
      return id;
    }));
  });

  app.delete("/v1/experiments/:id", async c => {
    await c.var.db.delete(schema.experiments).where(ownRow(schema.experiments, c.req.param("id"), uid(c)));
    return c.json({ ok: true });
  });

  /* ---------- mindfulness, diário, inventário, leituras ---------- */
  app.post("/v1/mindfulness", async c => {
    const m = await body(c, mindInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const p = x.content.practices.find(p => p.id === m.practiceId);
      if (!p) throw new HTTPException(404, { message: "Prática não encontrada" });
      const id = newId();
      await x.db.insert(schema.mindfulness).values({ ...m, secs: Math.max(30, m.secs), id, userId: x.userId, ts: x.now });
      await x.grant("mindfulness", `${p.name} · ${Math.max(1, Math.round(m.secs / 60))} min`, "mind", p.id, p.skills);
      return id;
    }));
  });

  app.post("/v1/journal", async c => {
    const j = await body(c, journalInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      const capped = x.capped("journal");
      await x.db.insert(schema.journal).values({ ...j, kind: j.prompt ? "reflexao" : "diario", id, userId: x.userId, ts: x.now });
      // a nota de autoestima/confiança nunca influencia o XP
      if (!capped) await x.grant("reflexao", j.prompt ? "Reflexão: " + j.prompt : "Registro no diário", "journal", id, ["estima", "confianca"]);
      return id;
    }));
  });

  app.post("/v1/inventory", async c => {
    const i = await body(c, inventoryInput);
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const id = newId();
      const capped = x.capped("inv");
      await x.db.insert(schema.inventory).values({ ...i, id, userId: x.userId, ts: x.now });
      if (!capped) await x.grant("reflexao", "Inventário de Valor", "inv", id, ["estima"]);
      return id;
    }));
  });
  app.delete("/v1/inventory/:id", async c => {
    await c.var.db.delete(schema.inventory).where(ownRow(schema.inventory, c.req.param("id"), uid(c)));
    return c.json({ ok: true });
  });

  app.post("/v1/reads/:id", async c => {
    const id = c.req.param("id");
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      if (x.state.reads[id]) return;
      const l = x.content.lessons.find(l => l.id === id), s = x.content.stoic.find(s => s.id === id);
      if (!l && !s) throw new HTTPException(404, { message: "Conteúdo não encontrado" });
      await x.db.insert(schema.reads).values({ userId: x.userId, contentId: id, ts: x.now }).onConflictDoNothing();
      await x.grant("leitura", l ? l.title : `${s!.author}: ${s!.concept}`, "read", id, (l ?? s)!.skills);
    }));
  });

  /* ---------- livros ---------- */
  app.post("/v1/books", async c => {
    const b = await body(c, bookInput);
    const id = newId();
    await c.var.db.insert(schema.books).values({ ...b, id, userId: uid(c), current: 0 });
    return c.json({ ok: true, id });
  });
  app.patch("/v1/books/:id", async c => {
    const b = await body(c, bookPatchInput);
    if (Object.keys(b).length) await c.var.db.update(schema.books).set(b).where(ownRow(schema.books, c.req.param("id"), uid(c)));
    return c.json({ ok: true });
  });
  app.delete("/v1/books/:id", async c => {
    const id = c.req.param("id"), u = uid(c);
    await c.var.db.delete(schema.books).where(ownRow(schema.books, id, u));
    return c.json({ ok: true });
  });
  app.post("/v1/books/:id/logs", async c => {
    const r = await body(c, readingLogInput);
    const bookId = c.req.param("id");
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      const b = x.state.books.find(b => b.id === bookId);
      if (!b) throw new HTTPException(404, { message: "Livro não encontrado" });
      const total = r.total ?? b.total;
      const to = Math.min(total, r.to);
      const capped = x.capped("book");
      await x.db.update(schema.books).set({ current: to, total }).where(ownRow(schema.books, bookId, x.userId));
      const id = newId();
      await x.db.insert(schema.readingLogs).values({ id, userId: x.userId, bookId, ts: x.now, from: b.current, to });
      const cat = x.content.books.find(cb => cb.id === b.catalogId);
      if (!capped) await x.grant("leitura", "Leitura: " + b.title, "book", bookId, cat?.skills ?? ["autonomia"]);
      return id;
    }));
  });
  app.post("/v1/books/:id/notes", async c => {
    const n = await body(c, noteInput);
    const bookId = c.req.param("id");
    return c.json(await runAction(c.var.db, uid(c), clientNow(c), async x => {
      if (!x.state.books.some(b => b.id === bookId)) throw new HTTPException(404, { message: "Livro não encontrado" });
      const id = newId();
      const capped = x.capped("note");
      await x.db.insert(schema.readingNotes).values({ ...n, id, userId: x.userId, bookId, ts: x.now });
      if (!capped) await x.grant("reflexao", n.kind === "reflexao" ? "Reflexão sobre leitura" : "Anotação de leitura", "note", bookId, ["autonomia", "estima"]);
      return id;
    }));
  });
}
