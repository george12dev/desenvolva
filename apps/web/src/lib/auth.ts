"use client";
import { createAuth } from "@desenvolva/kit";
import { clearLocalData } from "./local-data";

const auth = createAuth(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
export const { LOCAL_MODE, supabase, getToken, onAuthChange, localSignIn } = auth;

/** Sai da conta e apaga os dados pessoais guardados neste aparelho. */
export async function signOut() {
  clearLocalData();
  await auth.signOut();
}
