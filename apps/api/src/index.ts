import { createApp } from './app';
import { createPostgresDb } from './db/postgres';
import type { Env } from './env';
import { createVerifier } from './infra/auth';

let app: ReturnType<typeof createApp> | undefined;

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    app ??= createApp({
      webOrigin: env.WEB_ORIGIN,
      deps: (e) => {
        const bindings = e as Env;
        if (!bindings.HYPERDRIVE) throw new Error('HYPERDRIVE não configurado.');
        return {
          db: createPostgresDb(bindings.HYPERDRIVE.connectionString),
          verifyToken: createVerifier({
            supabaseUrl: bindings.SUPABASE_URL,
            environment: bindings.ENVIRONMENT,
          }),
        };
      },
    });
    return app.fetch(request, env, ctx);
  },
};
