/**
 * Apaga a conta de login no Supabase Auth (precisa da chave de serviço, só no servidor).
 * Sem chave configurada (local e testes), não faz nada.
 */
export function createAuthDeleter(opts: { supabaseUrl?: string; serviceKey?: string }) {
  const { supabaseUrl, serviceKey } = opts;
  return async (userId: string) => {
    if (!supabaseUrl || !serviceKey) return;
    const res = await fetch(`${supabaseUrl}/auth/v1/admin/users/${userId}`, {
      method: 'DELETE',
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
    });
    // 404 = já não existe: tudo bem.
    if (!res.ok && res.status !== 404) throw new Error(`auth delete ${res.status}`);
  };
}
