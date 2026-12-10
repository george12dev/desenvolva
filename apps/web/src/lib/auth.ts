"use client";
/* Login com Supabase Auth (Google e e-mail/senha). Sem variáveis do Supabase,
   o app entra em modo local com um usuário de desenvolvimento (a API precisa rodar com `pnpm dev:local`). */
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const LOCAL_MODE = !URL_ || !KEY;
export const DEV_TOKEN = "dev-token";

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient | null {
  if (LOCAL_MODE) return null;
  client ??= createClient(URL_!, KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}

export async function getToken(): Promise<string | null> {
  if (LOCAL_MODE) return localStorage.getItem("desenvolva.dev") ? DEV_TOKEN : null;
  const { data } = await supabase()!.auth.getSession();
  return data.session?.access_token ?? null;
}

export function onAuthChange(cb: (s: Session | null | "local") => void) {
  if (LOCAL_MODE) { cb(localStorage.getItem("desenvolva.dev") ? "local" : null); return () => {}; }
  const sb = supabase()!;
  sb.auth.getSession().then(({ data }) => cb(data.session));
  const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s));
  return () => data.subscription.unsubscribe();
}

export async function signOut() {
  if (LOCAL_MODE) localStorage.removeItem("desenvolva.dev");
  else await supabase()!.auth.signOut();
}
