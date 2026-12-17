export interface Env {
  WEB_ORIGIN: string;
  SUPABASE_URL?: string;
  ENVIRONMENT?: string;
  /** Segredo: chave de serviço do Supabase, só para apagar a conta de login. */
  SUPABASE_SERVICE_ROLE_KEY?: string;
  HYPERDRIVE?: { connectionString: string };
}
