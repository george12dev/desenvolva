/* Envio de notificações Web Push (VAPID) com @pushforge/builder, que usa só Web Crypto
   e por isso roda tanto no Cloudflare Workers quanto no Node.

   Chaves VAPID: se VAPID_PUBLIC_KEY e VAPID_PRIVATE_JWK existirem no ambiente, valem elas.
   Senão o servidor gera um par uma única vez e guarda na tabela app_keys, para os lembretes
   funcionarem sem nenhuma configuração. As chaves não podem mudar depois, senão os aparelhos
   inscritos param de receber (por isso o insert é "on conflict do nothing" e relemos em seguida). */
import { buildPushHTTPRequest } from "@pushforge/builder";
import { eq } from "drizzle-orm";
import { schema, type Db } from "../db";

export interface PushEnv { VAPID_PUBLIC_KEY?: string; VAPID_PRIVATE_JWK?: string; VAPID_CONTACT?: string; VAPID_AUTO?: string; WEB_ORIGIN?: string }
export interface PushMessage { title: string; body: string; url?: string; tag?: string }
export interface VapidKeys { publicKey: string; privateJWK: JsonWebKey }

const b64u = (b: ArrayBuffer) => {
  let s = "";
  for (const x of new Uint8Array(b)) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

/** Gera um par VAPID (P-256): chave pública "raw" em base64url e a privada em JWK. */
export async function generateVapid(): Promise<VapidKeys> {
  const k = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  const jwk = (await crypto.subtle.exportKey("jwk", k.privateKey)) as JsonWebKey;
  const publicKey = b64u((await crypto.subtle.exportKey("raw", k.publicKey)) as ArrayBuffer);
  return { publicKey, privateJWK: { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d } };
}

let cached: VapidKeys | null = null;

/** Chaves VAPID em uso, ou null se os lembretes estiverem desligados (VAPID_AUTO="off" sem chaves no ambiente). */
export async function vapidKeys(db: Db, env: PushEnv): Promise<VapidKeys | null> {
  if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_JWK) return { publicKey: env.VAPID_PUBLIC_KEY, privateJWK: JSON.parse(env.VAPID_PRIVATE_JWK) };
  if (env.VAPID_AUTO === "off") return null;
  if (cached) return cached;
  const read = async () => (await db.select().from(schema.appKeys).where(eq(schema.appKeys.name, "vapid")))[0];
  let row = await read();
  if (!row) {
    await db.insert(schema.appKeys).values({ name: "vapid", value: JSON.stringify(await generateVapid()) }).onConflictDoNothing();
    row = await read();
  }
  cached = JSON.parse(row!.value) as VapidKeys;
  return cached;
}
/** Só para testes: esquece as chaves lidas do banco. */
export const resetVapidCache = () => { cached = null; };

/** Contato exigido pelo VAPID ("sub"). O serviço da Apple recusa endereços inventados ou localhost,
    então, sem VAPID_CONTACT, usamos o endereço público do app. */
export function vapidContact(env: PushEnv): string {
  if (env.VAPID_CONTACT) return env.VAPID_CONTACT;
  const web = (env.WEB_ORIGIN ?? "").split(",").map(x => x.trim()).find(x => x.startsWith("https://"));
  return web ?? "mailto:lembretes@example.com";
}

/** Envia para todos os aparelhos do usuário. Inscrições expiradas (404/410) são apagadas. Retorna quantos receberam. */
export async function pushToUser(db: Db, env: PushEnv, userId: string, msg: PushMessage): Promise<number> {
  const keys = await vapidKeys(db, env);
  if (!keys) return 0;
  const subs = await db.select().from(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.userId, userId));
  // aparelhos da mesma pessoa em paralelo
  const res = await Promise.all(subs.map(async s => {
    try {
      const req = await buildPushHTTPRequest({
        privateJWK: keys.privateJWK,
        subscription: { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        message: { payload: { ...msg }, adminContact: vapidContact(env), options: { ttl: 4 * 3600, urgency: "normal", topic: msg.tag } }
      });
      const r = await fetch(req.endpoint, { method: "POST", headers: req.headers, body: req.body });
      if (r.status === 404 || r.status === 410) await db.delete(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.endpoint, s.endpoint));
      else if (r.ok) return 1;
      else console.error("push recusado", r.status, await r.text().catch(() => ""));
    } catch (e) {
      console.error("push falhou", e instanceof Error ? e.message : e);
    }
    return 0;
  }));
  const ok = res.reduce<number>((a, b) => a + b, 0);
  return ok;
}
