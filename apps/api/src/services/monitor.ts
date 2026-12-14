/* Monitoramento de erros: log estruturado (aparece no Workers Logs / no terminal) e,
   se SENTRY_DSN estiver definido, envio do evento ao Sentry pela API de envelopes (sem SDK). */
export interface MonitorEnv { SENTRY_DSN?: string; SENTRY_ENVIRONMENT?: string }
export interface ErrorReport { message: string; stack?: string; source: "api" | "web" | "admin" | "cron"; path?: string; route?: string; method?: string; userId?: string; url?: string; ua?: string; ray?: string }

export function logError(r: ErrorReport) {
  console.error(JSON.stringify({ level: "error", ts: new Date().toISOString(), ...r, stack: r.stack?.split("\n").slice(0, 8).join("\n") }));
}

export async function reportError(env: MonitorEnv, r: ErrorReport): Promise<void> {
  logError(r);
  if (!env.SENTRY_DSN) return;
  try {
    const dsn = new URL(env.SENTRY_DSN);
    const projectId = dsn.pathname.replace(/\//g, "");
    const eventId = crypto.randomUUID().replace(/-/g, "");
    const event = {
      event_id: eventId, timestamp: Date.now() / 1000, platform: "javascript", level: "error",
      environment: env.SENTRY_ENVIRONMENT || "production", tags: { source: r.source, path: r.path ?? "", route: r.route ?? "", ray: r.ray ?? "" },
      user: r.userId ? { id: r.userId } : undefined, request: r.url ? { url: r.url, headers: { "User-Agent": r.ua ?? "" } } : undefined,
      exception: { values: [{ type: "Error", value: r.message.slice(0, 500), stacktrace: r.stack ? { frames: r.stack.split("\n").slice(1, 20).reverse().map(l => ({ function: l.trim().slice(0, 200) })) } : undefined }] }
    };
    const body = `${JSON.stringify({ event_id: eventId, dsn: env.SENTRY_DSN })}\n${JSON.stringify({ type: "event" })}\n${JSON.stringify(event)}`;
    await fetch(`${dsn.protocol}//${dsn.host}/api/${projectId}/envelope/`, {
      method: "POST",
      headers: { "Content-Type": "application/x-sentry-envelope", "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${dsn.username}, sentry_client=desenvolva/1.0` },
      body
    });
  } catch { /* monitoramento nunca derruba a API */ }
}

/** Pedido mais lento que isto vira um aviso no log (com a rota, sem ids nem dados da pessoa). */
export const SLOW_MS = 1500;

export interface RequestLog { method: string; route: string; status: number; ms: number; ray?: string }

/** Uma linha JSON por pedido lento ou com erro do servidor. Pedidos normais não geram linha própria:
   o Workers Logs já registra cada chamada. Rota é o padrão (/v1/inventory/:id), nunca o caminho com ids. */
export function logRequest(r: RequestLog) {
  if (r.status >= 500) console.error(JSON.stringify({ level: "error", msg: "pedido", ...r }));
  else if (r.ms >= SLOW_MS) console.warn(JSON.stringify({ level: "warn", msg: "pedido lento", ...r }));
}
