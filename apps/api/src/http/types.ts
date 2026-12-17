import type { Db } from '../db/client';
import type { VerifyToken } from '../infra/auth';

export interface Deps {
  db: Db;
  verifyToken: VerifyToken;
  /** Apaga a conta de login (Supabase). Opcional: local e testes não têm. */
  deleteAuthUser?: (userId: string) => Promise<void>;
}

export type AppEnv = {
  Variables: { deps: Deps; userId: string };
};
