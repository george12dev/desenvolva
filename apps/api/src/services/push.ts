/* Envio de notificações Web Push (VAPID) com @pushforge/builder, que usa só Web Crypto
   e por isso roda tanto no Cloudflare Workers quanto no Node. */
import { buildPushHTTPRequest } from "@pushforge/builder";
import { eq } from "drizzle-orm";
import { schema, type Db } from "../db";

export interface PushEnv { VAPID_PUBLIC_KEY?: string; VAPID_PRIVATE_JWK?: string; VAPID_CONTACT?: string }
export interface PushMessage { title: string; body: string; url?: string; tag?: string }

export const pushEnabled = (env: PushEnv) => !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_JWK);

/** Envia para todos os aparelhos do usuário. Inscrições expiradas (404/410) são apagadas. Retorna quantos receberam. */
export async function pushToUser(db: Db, env: PushEnv, userId: string, msg: PushMessage): Promise<number> {
  if (!pushEnabled(env)) return 0;
  const privateJWK = JSON.parse(env.VAPID_PRIVATE_JWK!);
  const subs = await db.select().from(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.userId, userId));
  let ok = 0;
  for (const s of subs) {
    try {
      const req = await buildPushHTTPRequest({
        privateJWK,
        subscription: { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        message: { payload: { ...msg }, adminContact: env.VAPID_CONTACT || "mailto:contato@desenvolva.app", options: { ttl: 4 * 3600, urgency: "low", topic: msg.tag } }
      });
      const r = await fetch(req.endpoint, { method: "POST", headers: req.headers, body: req.body });
      if (r.status === 404 || r.status === 410) await db.delete(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.endpoint, s.endpoint));
      else if (r.ok) ok++;
    } catch (e) {
      console.error("push falhou", e instanceof Error ? e.message : e);
    }
  }
  return ok;
}
