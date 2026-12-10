/* Nome sugerido a partir da conta de login (Supabase Auth).
   Google manda o nome em user_metadata (given_name, full_name ou name). E-mail/senha não tem nome,
   então não sugerimos nada: a parte antes do @ costuma ser um apelido técnico ("joao.silva92"). */

/** Mesmo limite do campo "Como quer ser chamado". */
export const NAME_MAX = 40;

const str = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");

/** Primeiro nome vindo dos metadados da conta, ou "" quando não há nome. */
export function accountName(meta: Record<string, unknown> | null | undefined): string {
  if (!meta) return "";
  const given = str(meta.given_name);
  const full = str(meta.full_name) || str(meta.name);
  const first = given || full.split(" ")[0] || "";
  if (!first || first.includes("@")) return "";
  return first.slice(0, NAME_MAX);
}

/** Nome para pré-preencher: o que o usuário já salvou vence a sugestão da conta. */
export function initialName(saved: string, suggestion: string): string {
  return saved.trim() ? saved : suggestion;
}
