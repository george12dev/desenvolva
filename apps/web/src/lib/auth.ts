'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { API_URL, AUTH_MODE, SUPABASE_ANON_KEY, SUPABASE_URL } from './config';

const LOCAL_TOKEN = 'desenvolva.tokenLocal';
let supabase: SupabaseClient | undefined;

function client() {
  supabase ??= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, flowType: 'pkce' },
  });
  return supabase;
}

/** Token da sessão atual, ou null se a pessoa não entrou. */
export async function getToken(): Promise<string | null> {
  if (AUTH_MODE === 'local') return localStorage.getItem(LOCAL_TOKEN);
  const { data } = await client().auth.getSession();
  return data.session?.access_token ?? null;
}

/** Entrar: Google em produção; login de teste da API local em desenvolvimento. */
export async function signIn(): Promise<void> {
  if (AUTH_MODE === 'local') {
    const res = await fetch(`${API_URL}/dev/login`, { method: 'POST' });
    if (!res.ok) throw new Error('API local indisponível.');
    const { token } = (await res.json()) as { token: string };
    localStorage.setItem(LOCAL_TOKEN, token);
    return;
  }
  await client().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/hoje/` },
  });
}

export async function signOut(): Promise<void> {
  localStorage.removeItem('desenvolva.fila');
  if (AUTH_MODE === 'local') localStorage.removeItem(LOCAL_TOKEN);
  else await client().auth.signOut();
}
