"use client";
import { createApi } from "@desenvolva/kit";
import type { ActionResult, Content, UserState } from "@desenvolva/shared";
import { getToken } from "./auth";
import { flush, withOffline } from "./offline";

export { ApiError } from "@desenvolva/kit";
const base = createApi(process.env.NEXT_PUBLIC_API_URL, getToken);
/** Cliente da API com fila offline para ações. */
export const api = withOffline(base);
/** Sem fila: para chamadas que só fazem sentido na hora (ex.: atualizar o fuso). */
export const apiDirect = base;
export const flushQueue = () => flush(base);
export const getContent = () => api<Content>("/content");
export const getState = () => api<UserState>("/state");
export const act = (path: string, body?: unknown) => api<ActionResult & { queued?: boolean }>(path, { method: "POST", body: body ?? {} });
