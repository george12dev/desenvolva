/* O que as rotas compartilham: tipos do Hono, leitura do corpo, quem está logado e a hora do aparelho. */
import type { Context, Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { eq } from "drizzle-orm";
import type { ZodType } from "zod";
import { schema, type Db } from "../db";
import type { AuthUser } from "../auth";
import type { Limiter } from "../services/limits";
import type { AppDeps } from "../app";

export type Vars = { db: Db; user: AuthUser };
export type Api = Hono<{ Variables: Vars }>;
export type Ctx = Context<{ Variables: Vars }>;
/** Dependências que as rotas recebem de createApp. */
export interface Kit { deps: AppDeps; limits: (c: Context) => { writes: Limiter; ip: Limiter }; ip: (c: Context) => string }

/** Lê e valida o JSON do pedido; erro vira 400/422 com a mensagem do zod. */
export async function body<T>(c: Context, s: ZodType<T>): Promise<T> {
  let raw: unknown;
  try { raw = await c.req.json(); } catch { throw new HTTPException(400, { message: "JSON inválido" }); }
  const r = s.safeParse(raw);
  if (!r.success) throw new HTTPException(422, { message: r.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; ") });
  return r.data;
}

export const uid = (c: Ctx) => c.var.user.id;

export async function isAdmin(c: Ctx) {
  const [p] = await c.var.db.select({ isAdmin: schema.profiles.isAdmin }).from(schema.profiles).where(eq(schema.profiles.id, uid(c)));
  return !!p?.isAdmin;
}

/* Fila offline: o app reenvia ações feitas sem internet com a hora original (X-Client-Time)
   e uma chave única (Idempotency-Key). A hora vale se for dos últimos 7 dias; a chave evita duplicar. */
export function clientNow(c: Context): Date | null {
  const t = Number(c.req.header("X-Client-Time"));
  const now = Date.now();
  return Number.isFinite(t) && t > now - 7 * 864e5 && t <= now + 60_000 ? new Date(Math.min(t, now)) : null;
}
