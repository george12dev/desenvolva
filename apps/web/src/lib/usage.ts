"use client";
/* Contagem anônima de uso: só o nome do evento (lista fechada em USAGE_EVENTS) vai para a API, em lotes.
   Não vai login, id de aparelho, horário exato nem conteúdo. A API soma por dia e evento e mais nada.
   "app:dia" sai uma vez por dia por aparelho, para saber quantos aparelhos abriram o app sem saber quais. */
import type { UsageEvent } from "@desenvolva/shared";

const URL_ = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8787").replace(/\/$/, "") + "/v1/usage";
const DAY_KEY = "desenvolva.uso.dia";
let queue: UsageEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let installed = false;

function send() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!queue.length) return;
  const events = queue.splice(0, 50);
  // keepalive: chega mesmo se a pessoa fechar a aba logo depois; sem login de propósito
  fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ events }), keepalive: true }).catch(() => { /* contagem nunca atrapalha o app */ });
  if (queue.length) send();
}

/** Conta um evento (vai junto com os próximos em até 15 s, ou ao sair do app). */
export function track(e: UsageEvent) {
  if (typeof window === "undefined") return;
  if (!installed) {
    installed = true;
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") send(); });
    try {
      const today = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem(DAY_KEY) !== today) { localStorage.setItem(DAY_KEY, today); queue.push("app:dia"); }
    } catch { /* sem armazenamento: não conta o dia */ }
  }
  queue.push(e);
  if (queue.length >= 20) send();
  else if (!timer) timer = setTimeout(send, 15_000);
}

/** Só para testes. */
export const _pending = () => [...queue];
