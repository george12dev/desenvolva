/* Trilhas guiadas (docs/specs/trilhas.md): começar, voltar e pausar. Uma trilha ativa por vez.
   O progresso vem dos registros (packages/shared/src/trails.ts); aqui só se guarda quando cada trilha
   começou, ficou ativa e foi pausada. Nada aqui dá ou tira XP. */
import { HTTPException } from "hono/http-exception";
import { and, eq, isNotNull, like, ne, or, isNull, lt } from "drizzle-orm";
import { TRAILS, TRAIL_KEY } from "@desenvolva/shared";
import { schema } from "../db";
import { uid, type Api, type Kit } from "./kit";

const Q = schema.questProgress;
const trailOf = (id: string) => {
  const t = TRAILS.find(x => x.id === id);
  if (!t) throw new HTTPException(404, { message: "Trilha não encontrada" });
  return TRAIL_KEY + t.id;
};

export function trailRoutes(app: Api, _kit: Kit) {
  /** Começa (ou retoma) uma trilha. A que estava ativa fica pausada, sem perder nada. */
  app.post("/v1/trails/:id", async c => {
    const key = trailOf(c.req.param("id")), userId = uid(c), now = new Date();
    // pausa só a que está ativa agora (ativa e sem pausa depois), para não mexer na data de pausas antigas
    await c.var.db.update(Q).set({ pausedAt: now }).where(and(eq(Q.userId, userId), like(Q.mentorId, `${TRAIL_KEY}%`), ne(Q.mentorId, key),
      isNotNull(Q.activeAt), or(isNull(Q.pausedAt), lt(Q.pausedAt, Q.activeAt))));
    await c.var.db.insert(Q).values({ userId, mentorId: key, startedAt: now, activeAt: now })
      .onConflictDoUpdate({ target: [Q.userId, Q.mentorId], set: { activeAt: now } });
    return c.json({ ok: true });
  });
  /** Pausa a trilha. Voltar depois continua de onde parou. */
  app.post("/v1/trails/:id/pause", async c => {
    const key = trailOf(c.req.param("id"));
    await c.var.db.update(Q).set({ pausedAt: new Date() }).where(and(eq(Q.userId, uid(c)), eq(Q.mentorId, key)));
    return c.json({ ok: true });
  });
}
