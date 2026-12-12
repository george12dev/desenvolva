/* Observabilidade: Server-Timing em todo pedido, log só dos lentos/erros (com a rota, sem ids) e /health/db. */
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { seedItems } from "@desenvolva/shared";
import { createApp } from "../src/app";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db";
import { invalidateContent } from "../src/services/game";
import { logRequest, SLOW_MS } from "../src/services/monitor";

const U = "66666666-6666-4666-8666-666666666666";
let db: Db;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  const d = drizzle(new PGlite(), { schema });
  await migrate(d, { migrationsFolder: "./drizzle" });
  await d.insert(schema.contentItems).values(seedItems().map(r => ({ ...r, data: r.data as object })));
  db = d as unknown as Db;
  invalidateContent();
  app = createApp({ db: () => ({ db }), verify: async t => (t === "t" ? { id: U, email: "o@x.com" } : null), env: () => ({}) });
});
afterEach(() => vi.restoreAllMocks());

describe("observabilidade", () => {
  it("todo pedido leva Server-Timing", async () => {
    const r = await app.request("/v1/state", { headers: { Authorization: "Bearer t" } });
    expect(r.status).toBe(200);
    expect(r.headers.get("Server-Timing")).toMatch(/^app;dur=\d+$/);
  });
  it("log de pedido lento usa o padrão da rota, sem ids", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const spy = vi.spyOn(Date, "now");
    let t = 1_000_000;
    spy.mockImplementation(() => (t += SLOW_MS)); // cada leitura do relógio avança muito: o pedido parece lento
    await app.request("/v1/books/abc123", { method: "PATCH", headers: { Authorization: "Bearer t", "Content-Type": "application/json" }, body: "{}" });
    spy.mockRestore();
    const line = warn.mock.calls.map(c => String(c[0])).find(l => l.includes("pedido lento"));
    expect(line).toBeTruthy();
    const j = JSON.parse(line!);
    expect(j.route).toBe("/v1/books/:id");
    expect(line).not.toContain("abc123");
  });
  it("pedido rápido e sem erro não gera linha", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    logRequest({ method: "GET", route: "/v1/state", status: 200, ms: 20 });
    expect(warn).not.toHaveBeenCalled();
    expect(err).not.toHaveBeenCalled();
  });
  it("/health/db confere o banco", async () => {
    const r = await app.request("/health/db");
    expect(r.status).toBe(200);
    const j = (await r.json()) as { ok: boolean; dbMs: number };
    expect(j.ok).toBe(true);
    expect(typeof j.dbMs).toBe("number");
  });
});
