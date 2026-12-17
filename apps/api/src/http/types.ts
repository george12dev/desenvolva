import type { Db } from '../db/client';
import type { VerifyToken } from '../infra/auth';

export interface Deps {
  db: Db;
  verifyToken: VerifyToken;
}

export type AppEnv = {
  Variables: { deps: Deps; userId: string };
};
