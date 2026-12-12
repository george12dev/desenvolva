/* Estado, perfil, aceite, exportar/importar e excluir conta. */
import { eq } from "drizzle-orm";
import { fromLegacy, legacyExport, prefsInput, dayKey, consentInput, CONSENT_VERSION } from "@desenvolva/shared";
import { schema, type Db } from "../db";
import { deleteUserData, finalize, getContent, loadState } from "../services/game";
import { body, uid, isAdmin, type Api, type Kit } from "./kit";

export function meRoutes(app: Api, { deps }: Kit) {
  /* ---------- estado e perfil ---------- */
  app.get("/v1/state", async c => c.json(await loadState(c.var.db, uid(c))));

  app.patch("/v1/me", async c => {
    const p = await body(c, prefsInput);
    // valores de XP só mudam pelo admin: mudar o próprio XP tiraria o sentido do número
    if (p.xpConfig && !(await isAdmin(c))) delete p.xpConfig;
    if (Object.keys(p).length) await c.var.db.update(schema.profiles).set(p).where(eq(schema.profiles.id, uid(c)));
    return c.json({ ok: true });
  });

  /** Aceite do uso de dados sensíveis (LGPD). Guarda quando e qual versão do texto foi aceita. */
  app.post("/v1/me/consent", async c => {
    const { version } = await body(c, consentInput);
    const at = new Date();
    await c.var.db.update(schema.profiles).set({ consentAt: at, consentVersion: version }).where(eq(schema.profiles.id, uid(c)));
    return c.json({ ok: true, consentAt: at.getTime(), consentVersion: CONSENT_VERSION });
  });

  app.post("/v1/me/reroll", async c => {
    const st = await loadState(c.var.db, uid(c));
    const day = dayKey(Date.now(), st.profile.timezone);
    const n = st.profile.reroll.day === day ? st.profile.reroll.n + 1 : 1;
    await c.var.db.update(schema.profiles).set({ reroll: { day, n } }).where(eq(schema.profiles.id, uid(c)));
    return c.json({ ok: true });
  });

  app.get("/v1/export", async c => {
    c.header("Content-Disposition", `attachment; filename="desenvolva-${new Date().toISOString().slice(0, 10)}.json"`);
    return c.json({ format: "desenvolva-v2", exportedAt: Date.now(), state: await loadState(c.var.db, uid(c)) });
  });

  app.delete("/v1/me", async c => {
    const id = uid(c);
    await deleteUserData(c.var.db, id);
    const env = deps.env(c);
    let authDeleted = false;
    if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
      const r = await fetch(`${env.SUPABASE_URL.replace(/\/$/, "")}/auth/v1/admin/users/${id}`, { method: "DELETE", headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` } });
      authDeleted = r.ok;
    }
    return c.json({ ok: true, authDeleted });
  });

  /** Importa o JSON exportado pelo app v1. Itens com o mesmo id são ignorados (pode repetir sem duplicar). */
  app.post("/v1/import", async c => {
    const raw = await body(c, legacyExport);
    const p = fromLegacy(raw);
    const db = c.var.db, userId = uid(c), S = schema, d = (t: number) => new Date(t);
    const ins = async <T>(table: Parameters<Db["insert"]>[0], rows: T[]) => { if (rows.length) await db.insert(table).values(rows as never).onConflictDoNothing(); };
    const content = await getContent(db);
    await loadState(db, userId); // garante livros do catálogo
    const prefs = Object.fromEntries(Object.entries({ name: p.prefs.name, priorities: p.prefs.priorities, frequency: p.prefs.frequency, difficulty: p.prefs.difficulty, xpConfig: p.prefs.xpConfig, favorites: p.prefs.favorites }).filter(([, v]) => v !== undefined));
    const okPrefs = prefsInput.safeParse(prefs);
    if (okPrefs.success && Object.keys(okPrefs.data).length) await db.update(S.profiles).set({ ...okPrefs.data, onboarded: true }).where(eq(S.profiles.id, userId));
    await ins(S.xpTransactions, p.xp.map(t => ({ ...t, userId, ts: d(t.ts) })));
    await ins(S.completions, p.completions.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.quests, p.quests.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.experiments, p.experiments.map(({ doneTs, ...x }) => ({ ...x, userId, ts: d(x.ts), doneAt: doneTs ? d(doneTs) : null })));
    await ins(S.mindfulness, p.mindfulness.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.journal, p.journal.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.inventory, p.inventory.map(x => ({ ...x, userId, ts: d(x.ts) })));
    await ins(S.reads, Object.entries(p.reads).map(([contentId, ts]) => ({ userId, contentId, ts: d(ts) })));
    // livros: atualiza progresso dos livros do catálogo; livros próprios são criados
    const current = await db.select().from(S.books).where(eq(S.books.userId, userId));
    const idMap: Record<string, string> = {};
    for (const b of p.books) {
      const match = b.catalogId ? current.find(x => x.catalogId === b.catalogId) : null;
      if (match) { idMap[b.id] = match.id; if (b.current > match.current) await db.update(S.books).set({ current: b.current, total: b.total }).where(eq(S.books.id, match.id)); }
      else { idMap[b.id] = `${userId.slice(0, 8)}-${b.id}`; await ins(S.books, [{ ...b, id: idMap[b.id], userId }]); }
    }
    await ins(S.readingLogs, p.readingLogs.map(x => ({ ...x, bookId: idMap[x.bookId] ?? x.bookId, userId, ts: d(x.ts) })));
    await ins(S.readingNotes, p.readingNotes.map(x => ({ ...x, bookId: idMap[x.bookId] ?? x.bookId, userId, ts: d(x.ts) })));
    const { state: _after, ...res } = await finalize(db, userId, content);
    return c.json({ ok: true, imported: { xp: p.xp.length, experiments: p.experiments.length, journal: p.journal.length }, ...res });
  });
}
