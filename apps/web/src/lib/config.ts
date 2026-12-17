/** Configuração pública do site (lida no build). Sem Supabase configurado, usa o login de teste local. */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787';
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const AUTH_MODE: 'supabase' | 'local' = SUPABASE_URL ? 'supabase' : 'local';
