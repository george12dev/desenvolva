export interface Env {
  WEB_ORIGIN: string;
  SUPABASE_URL?: string;
  ENVIRONMENT?: string;
  HYPERDRIVE?: { connectionString: string };
}
