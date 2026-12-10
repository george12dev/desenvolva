/* Cliente da API: adiciona o token, trata falta de conexão e traduz erros. */
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

export type ApiFn = <T = unknown>(path: string, init?: { method?: string; body?: unknown }) => Promise<T>;

export function createApi(baseUrl: string | undefined, getToken: () => Promise<string | null>): ApiFn {
  const API_URL = (baseUrl || "http://localhost:8787").replace(/\/$/, "");
  return async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
    const token = await getToken();
    let r: Response;
    try {
      r = await fetch(API_URL + "/v1" + path, {
        method: init.method || (init.body ? "POST" : "GET"),
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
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
