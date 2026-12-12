/* Administração: conteúdo, mensagens do contato e contagem de uso. */
import { HTTPException } from "hono/http-exception";
import { and, desc, eq, gte, inArray, sql } from "drizzle-orm";
import type { ZodType } from "zod";
import { CONTENT_TYPES, contentSchemas, type ContentType } from "@desenvolva/shared";
import { schema } from "../db";
import { invalidateContent } from "../services/game";
import { isAdmin, type Api, type Ctx, type Kit } from "./kit";

export function adminRoutes(app: Api, _kit: Kit) {
  /* ---------- administração de conteúdo ---------- */
  const admin = async (c: Ctx) => {
    if (!(await isAdmin(c))) throw new HTTPException(403, { message: "Apenas administradores" });
  };

  /* mensagens do "Falar com o responsável" e contagem de uso */
  app.get("/v1/admin/messages", async c => {
    await admin(c);
    const rows = await c.var.db.select().from(schema.contactMessages).orderBy(desc(schema.contactMessages.createdAt)).limit(200);
    return c.json(rows.map(r => ({ ...r, createdAt: r.createdAt.getTime(), handledAt: r.handledAt?.getTime() ?? null })));
  });
  app.patch("/v1/admin/messages/:id", async c => {
    await admin(c);
    const raw = (await c.req.json().catch(() => null)) as { handled?: boolean } | null;
    if (typeof raw?.handled !== "boolean") throw new HTTPException(422, { message: "Informe handled" });
    const id = c.req.param("id");
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HTTPException(404, { message: "Mensagem não encontrada" });
    await c.var.db.update(schema.contactMessages).set({ handledAt: raw.handled ? new Date() : null }).where(eq(schema.contactMessages.id, id));
    return c.json({ ok: true });
  });
  app.get("/v1/admin/usage", async c => {
    await admin(c);
    const days = Math.min(120, Math.max(1, Number(c.req.query("days")) || 28));
    const from = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);
    const rows = await c.var.db.select().from(schema.usageCounts).where(gte(schema.usageCounts.day, from));
    const [{ open }] = await c.var.db.select({ open: sql<number>`count(*)::int` }).from(schema.contactMessages).where(sql`${schema.contactMessages.handledAt} is null`);
    return c.json({ from, days, rows, openMessages: open });
  });
  const ctype = (c: Ctx) => {
    const t = c.req.param("type") as ContentType;
    if (!CONTENT_TYPES.includes(t)) throw new HTTPException(404, { message: "Tipo desconhecido" });
    return t;
  };

  app.get("/v1/admin/content", async c => {
    await admin(c);
    return c.json(await c.var.db.select().from(schema.contentItems));
  });
  app.put("/v1/admin/content/:type/:id", async c => {
    await admin(c);
    const type = ctype(c);
    const raw = (await c.req.json().catch(() => null)) as { data?: unknown; sort?: number; active?: boolean } | null;
    if (!raw) throw new HTTPException(400, { message: "JSON inválido" });
    const parsed = (contentSchemas[type] as ZodType<{ id: string }>).safeParse(raw.data);
    if (!parsed.success) throw new HTTPException(422, { message: parsed.error.issues.map(i => `${i.path.join(".")}: ${i.message}`).join("; ") });
    const oldId = c.req.param("id");
    const db = c.var.db;
    const row = { type, id: parsed.data.id, data: parsed.data, sort: Number(raw.sort ?? 0), active: raw.active ?? true, updatedAt: new Date() };
    if (oldId !== parsed.data.id) await db.delete(schema.contentItems).where(and(eq(schema.contentItems.type, type), eq(schema.contentItems.id, oldId)));
    await db.insert(schema.contentItems).values(row).onConflictDoUpdate({ target: [schema.contentItems.type, schema.contentItems.id], set: { data: row.data, sort: row.sort, active: row.active, updatedAt: row.updatedAt } });
    invalidateContent();
    return c.json({ ok: true });
  });
  app.delete("/v1/admin/content/:type/:id", async c => {
    await admin(c);
    await c.var.db.delete(schema.contentItems).where(and(eq(schema.contentItems.type, ctype(c)), eq(schema.contentItems.id, c.req.param("id"))));
    invalidateContent();
    return c.json({ ok: true });
  });
  app.post("/v1/admin/content/reorder", async c => {
    await admin(c);
    const raw = (await c.req.json().catch(() => null)) as { type?: string; ids?: string[] } | null;
    if (!raw?.type || !Array.isArray(raw.ids) || !CONTENT_TYPES.includes(raw.type as ContentType)) throw new HTTPException(422, { message: "Informe type e ids" });
    const rows = await c.var.db.select().from(schema.contentItems).where(and(eq(schema.contentItems.type, raw.type), inArray(schema.contentItems.id, raw.ids)));
    for (const r of rows) await c.var.db.update(schema.contentItems).set({ sort: raw.ids.indexOf(r.id), updatedAt: new Date() }).where(and(eq(schema.contentItems.type, r.type), eq(schema.contentItems.id, r.id)));
    invalidateContent();
    return c.json({ ok: true });
  });
}
