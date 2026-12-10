"use client";
import { createApi } from "@desenvolva/kit";
import { getToken } from "./auth";

export { ApiError } from "@desenvolva/kit";
export const api = createApi(process.env.NEXT_PUBLIC_API_URL, getToken);
