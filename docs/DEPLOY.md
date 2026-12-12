# Deploy (produção)

Tudo roda no plano grátis: **Supabase** (banco e login) e **Cloudflare** (API, app e admin).
O GitHub Actions faz o deploy sozinho a cada push na `main`, **depois que o CI passa** naquele commit (se o CI falhar, nada vai ao ar). Nenhum segredo fica no código.
Se o GitHub Actions estiver parado, veja [DEPLOY-MANUAL.md](DEPLOY-MANUAL.md).

## Configuração (uma vez)

Em **GitHub → Settings → Secrets and variables → Actions**:

| Tipo | Nome | Valor |
| --- | --- | --- |
| Segredo | `SUPABASE_DB_URL` | Supabase → **Connect** → *Session pooler* (porta 5432), com a senha do banco no lugar de `[YOUR-PASSWORD]` |
| Segredo | `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → `service_role` (opcional) |
| Segredo | `CLOUDFLARE_API_TOKEN` | Token com *Workers Scripts: Edit*, *Hyperdrive: Edit* e *Account Settings: Read* |
| Segredo | `BACKUP_PASSPHRASE` | Opcional: senha para criptografar os backups |
| Variável | `CLOUDFLARE_ACCOUNT_ID` | ID da conta Cloudflare |
| Variável | `SUPABASE_URL` | `https://SEU-PROJETO.supabase.co` |
| Variável | `SUPABASE_ANON_KEY` | chave `anon` (pública) |
| Variável | `GOOGLE_SITE_VERIFICATION` | Opcional: código do Google Search Console (só o valor de `content`), para publicar o login do Google. Veja [OAUTH-GOOGLE.md](OAUTH-GOOGLE.md) |
| Variável | `ADMIN_EMAILS` | e-mails que podem abrir o admin, separados por vírgula |

## O que cada workflow faz

- **Deploy** (`deploy.yml`): roda quando o CI da `main` termina com sucesso (ou manualmente). Aplica as migrações e o conteúdo inicial, cria ou atualiza o Hyperdrive
  `desenvolva-db` (sem cache de consultas), publica a API, o app e o admin no `workers.dev` e confere `/health`.
  As URLs aparecem no resumo da execução. `WEB_ORIGIN` (CORS) é calculado a partir delas.
- **Manter o Supabase ativo** (`keepalive.yml`): consulta o banco e o login duas vezes por semana.
- **Backup do banco** (`backup.yml`): todo dia, `pg_dump` dos esquemas `public` e `drizzle` e das contas
  (`auth.users`, `auth.identities`), guardado 30 dias como *artifact* da execução.

## Login (Supabase → Authentication)

- **URL Configuration**: *Site URL* = URL do app; em *Redirect URLs*, a URL do app e a do admin com `/**`
  no final, e `http://localhost:3000/**`.
- **Google**: OAuth Client do tipo "Aplicativo da Web" no Google Cloud, com o redirect
  `https://SEU-PROJETO.supabase.co/auth/v1/callback`.

## Restaurar um backup

```bash
# baixe o artifact, e se estiver criptografado: gpg -d desenvolva-AAAA-MM-DD.tar.gz.gpg > b.tar.gz
tar -xzf desenvolva-AAAA-MM-DD.tar.gz
pg_restore --no-owner --clean --if-exists -d "$SUPABASE_DB_URL" app.dump
pg_restore --no-owner --data-only -d "$SUPABASE_DB_URL" auth.dump   # só num projeto novo, sem contas
```

## Lembretes (notificações)

Funcionam sem configurar nada: na primeira vez, a API gera as chaves VAPID e guarda na tabela `app_keys`.
Elas não podem mudar depois (os aparelhos inscritos deixariam de receber). Para usar chaves próprias,
defina `VAPID_PUBLIC_KEY` e o segredo `VAPID_PRIVATE_JWK` no Worker (`npx @pushforge/builder vapid`);
`VAPID_AUTO=off` desliga a geração automática. O cron do Worker (`*/15 * * * *`) envia os lembretes.

- Android: Chrome, direto no site ou no app instalado.
- iPhone: só com o app na Tela de Início (Safari → Compartilhar → Adicionar à Tela de Início), iOS 16.4+.
- No máximo dois por dia; não chegam se a Meta de hoje já foi feita ou se a pessoa tocou em "Parar por hoje".
