/* Notificações: chave pública, inscrição do aparelho, teste e "parar por hoje". */
import { HTTPException } from "hono/http-exception";
import { and, eq } from "drizzle-orm";
import { pushSubInput, pushUnsubInput } from "@desenvolva/shared";
import { schema } from "../db";
import { pushToUser, vapidKeys } from "../services/push";
import { restToday } from "../services/reminders";
import { body, uid, type Api, type Kit } from "./kit";

export function pushRoutes(app: Api, { deps }: Kit) {
  /* ---------- notificações (lembretes) ---------- */
  app.get("/v1/push/key", async c => c.json({ key: (await vapidKeys(c.var.db, deps.env(c)))?.publicKey ?? null }));
  // "parar por hoje" no Início: sem mais lembretes neste dia
  app.post("/v1/reminder/rest", async c => { await restToday(c.var.db, uid(c)); return c.json({ ok: true }); });
  app.put("/v1/push", async c => {
    const s = await body(c, pushSubInput);
    await c.var.db.insert(schema.pushSubscriptions).values({ endpoint: s.endpoint, userId: uid(c), p256dh: s.keys.p256dh, auth: s.keys.auth })
      .onConflictDoUpdate({ target: schema.pushSubscriptions.endpoint, set: { userId: uid(c), p256dh: s.keys.p256dh, auth: s.keys.auth } });
    return c.json({ ok: true });
  });
  app.delete("/v1/push", async c => {
    const s = await body(c, pushUnsubInput);
    await c.var.db.delete(schema.pushSubscriptions).where(and(eq(schema.pushSubscriptions.endpoint, s.endpoint), eq(schema.pushSubscriptions.userId, uid(c))));
    return c.json({ ok: true });
  });
  app.post("/v1/push/test", async c => {
    const n = await pushToUser(c.var.db, deps.env(c), uid(c), { title: "Meta de hoje", body: "Assim vai chegar o seu lembrete. Ele só aparece se ainda faltar algo da meta.", url: "/", tag: "lembrete" });
    if (!n) throw new HTTPException(409, { message: "Nenhum aparelho recebeu. Ative as notificações neste aparelho e tente de novo." });
    return c.json({ ok: true, sent: n });
  });
}
