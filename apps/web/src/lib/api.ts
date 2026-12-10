"use client";
import { createApi } from "@desenvolva/kit";
import type { ActionResult, Content, UserState } from "@desenvolva/shared";
import { getToken } from "./auth";

export { ApiError } from "@desenvolva/kit";
export const api = createApi(process.env.NEXT_PUBLIC_API_URL, getToken);
export const getContent = () => api<Content>("/content");
export const getState = () => api<UserState>("/state");
export const act = (path: string, body?: unknown) => api<ActionResult>(path, { method: "POST", body: body ?? {} });
