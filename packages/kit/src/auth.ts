/* Login com Supabase Auth (Google e e-mail/senha). Sem URL e chave do Supabase,
   entra em modo local com um usuário de desenvolvimento (a API precisa rodar com `pnpm dev:local`). */
import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

export const DEV_TOKEN = "dev-token";
const DEV_KEY = "desenvolva.dev";

export function createAuth(url: string | undefined, key: string | undefined) {
  const LOCAL_MODE = !url || !key;
  let client: SupabaseClient | null = null;

  function supabase(): SupabaseClient | null {
    if (LOCAL_MODE) return null;
    client ??= createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    return client;
  }
  async function getToken(): Promise<string | null> {
    if (LOCAL_MODE) return localStorage.getItem(DEV_KEY) ? DEV_TOKEN : null;
    const { data } = await supabase()!.auth.getSession();
    return data.session?.access_token ?? null;
  }
  function onAuthChange(cb: (s: Session | null | "local") => void) {
    if (LOCAL_MODE) { cb(localStorage.getItem(DEV_KEY) ? "local" : null); return () => {}; }
    const sb = supabase()!;
    sb.auth.getSession().then(({ data }) => cb(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s));
    return () => data.subscription.unsubscribe();
  }
  function localSignIn() { localStorage.setItem(DEV_KEY, "1"); }
  async function signOut() {
    if (LOCAL_MODE) localStorage.removeItem(DEV_KEY);
    else await supabase()!.auth.signOut();
  }
  return { LOCAL_MODE, supabase, getToken, onAuthChange, localSignIn, signOut };
}

/** Traduz as mensagens de erro mais comuns do Supabase Auth. */
export function traduzAuth(m: string): string {
  if (/invalid login/i.test(m)) return "E-mail ou senha incorretos.";
  if (/already registered/i.test(m)) return "Este e-mail já tem conta. Tente entrar.";
  if (/email not confirmed/i.test(m)) return "Confirme seu e-mail antes de entrar.";
  if (/password should be/i.test(m)) return "A senha precisa ter pelo menos 8 caracteres.";
  if (/rate limit/i.test(m)) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return m;
}
