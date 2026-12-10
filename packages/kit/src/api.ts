/* Cliente da API: adiciona o token, trata falta de conexão e traduz erros. */
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

export interface ApiInit { method?: string; body?: unknown; headers?: Record<string, string> }
export type ApiFn = <T = unknown>(path: string, init?: ApiInit) => Promise<T>;

export function createApi(baseUrl: string | undefined, getToken: () => Promise<string | null>): ApiFn {
  const API_URL = (baseUrl || "http://localhost:8787").replace(/\/$/, "");
  return async function api<T = unknown>(path: string, init: ApiInit = {}): Promise<T> {
    const token = await getToken();
    let r: Response;
    try {
      r = await fetch(API_URL + "/v1" + path, {
        method: init.method || (init.body ? "POST" : "GET"),
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...init.headers },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined
      });
    } catch {
      throw new ApiError(0, "Sem conexão com o servidor. Verifique sua internet e tente de novo.");
    }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new ApiError(r.status, (data as { error?: string }).error || "Algo deu errado.");
    return data as T;
  };
}

/** Envia erros do navegador para a API (/v1/client-errors), no máximo 5 por carregamento de página. */
export function installErrorReporting(baseUrl: string | undefined, source: "web" | "admin") {
  if (typeof window === "undefined" || (window as { __errRep?: boolean }).__errRep) return;
  (window as { __errRep?: boolean }).__errRep = true;
  const url = (baseUrl || "http://localhost:8787").replace(/\/$/, "") + "/v1/client-errors";
  let n = 0;
  const send = (message: string, stack?: string) => {
    if (n++ >= 5 || !message) return;
    fetch(url, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: message.slice(0, 1000), stack: stack?.slice(0, 4000), url: location.pathname, source }) }).catch(() => {});
  };
  window.addEventListener("error", e => send(e.message, e.error?.stack));
  window.addEventListener("unhandledrejection", e => { const r = e.reason; send(r instanceof Error ? r.message : String(r), r instanceof Error ? r.stack : undefined); });
}
