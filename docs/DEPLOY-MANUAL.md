# Deploy manual (sem GitHub Actions)

Use quando o GitHub Actions estiver parado (por exemplo, cobrança). Faz exatamente o que o
[`deploy.yml`](../.github/workflows/deploy.yml) faz, só que no seu Mac, na pasta `~/dev/desenvolva`.

> Sem o CI, ninguém confere o código antes de publicar. Por isso o passo 2 roda os testes à mão.

## 1. Preparar (uma vez)

Os segredos do GitHub não podem ser lidos de volta, então pegue os valores na fonte.
Crie o arquivo `~/desenvolva-deploy.env` (fora do repositório, nunca commite):

```bash
export CLOUDFLARE_API_TOKEN="..."   # Cloudflare → My Profile → API Tokens (Workers Scripts: Edit, Hyperdrive: Edit, Account Settings: Read)
export CLOUDFLARE_ACCOUNT_ID="..."  # Cloudflare → Workers & Pages → Account ID (coluna da direita)
export SUPABASE_DB_URL="postgresql://postgres.XXXX:SENHA@aws-0-....pooler.supabase.com:5432/postgres"  # Supabase → Connect → Session pooler (porta 5432)
export SUPABASE_URL="https://SEU-PROJETO.supabase.co"
export SUPABASE_ANON_KEY="..."      # Supabase → Project Settings → API Keys → anon
export ADMIN_EMAILS="voce@exemplo.com"
# opcionais
export SUPABASE_SERVICE_ROLE_KEY="" # service_role: exclui o login junto com a conta
export GOOGLE_SITE_VERIFICATION=""  # código do Google Search Console
```

```bash
chmod 600 ~/desenvolva-deploy.env
```

Ferramentas: Node 22 (`nvm use`, por causa do `.nvmrc`) e pnpm (`corepack enable`).

## 2. Atualizar e conferir

```bash
cd ~/dev/desenvolva
git checkout main && git pull
pnpm install --frozen-lockfile
pnpm typecheck && pnpm lint && pnpm test
```

Se algo falhar, pare aqui.

## 3. Publicar

Rode tudo no mesmo terminal, nesta ordem:

```bash
source ~/desenvolva-deploy.env

# a) Banco: migrações e conteúdo inicial
DATABASE_URL_DIRECT="$SUPABASE_DB_URL" pnpm db:migrate
DATABASE_URL_DIRECT="$SUPABASE_DB_URL" pnpm db:seed

# b) Hyperdrive e wrangler.toml da API (mostra as 3 URLs no fim)
node scripts/deploy/prepare.mjs
export API_URL="https://desenvolva-api.SEU-SUBDOMINIO.workers.dev"   # copie a URL "api" que apareceu

# c) API
cd apps/api
pnpm exec wrangler deploy
node -e '
  const u = new URL(process.env.SUPABASE_DB_URL); u.port = "6543";
  const s = { DATABASE_URL: u.toString() };
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) s.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  require("fs").writeFileSync("/tmp/dsv-secrets.json", JSON.stringify(s), { mode: 0o600 });
'
pnpm exec wrangler secret bulk /tmp/dsv-secrets.json
rm -f /tmp/dsv-secrets.json
cd ../..

# d) Build do app e do admin
NEXT_PUBLIC_API_URL="$API_URL" \
NEXT_PUBLIC_SUPABASE_URL="$SUPABASE_URL" \
NEXT_PUBLIC_SUPABASE_ANON_KEY="$SUPABASE_ANON_KEY" \
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION="$GOOGLE_SITE_VERIFICATION" \
pnpm --filter @desenvolva/web --filter @desenvolva/admin build

# e) App e admin
pnpm --filter @desenvolva/api exec wrangler deploy --config ../web/wrangler.toml
pnpm --filter @desenvolva/api exec wrangler deploy --config ../admin/wrangler.toml

# f) Desfazer a mudança local no wrangler.toml (o passo b edita o arquivo)
git checkout apps/api/wrangler.toml
```

## 4. Conferir se subiu

```bash
curl -fsS "$API_URL/health"      # deve responder sem erro
curl -fsS "$API_URL/health/db"   # confere o banco
```

Depois abra o app e o admin (URLs `web` e `admin` do passo b), entre e faça uma ação simples.

## Problemas comuns

- **"Falta CLOUDFLARE_..."**: esqueceu o `source ~/desenvolva-deploy.env` neste terminal.
- **Erro de permissão no Cloudflare**: o token precisa das 3 permissões do passo 1.
- **App abre mas não carrega dados**: o build (passo d) foi feito sem `API_URL`. Refaça d e e.
- **`git status` mostra `apps/api/wrangler.toml` alterado**: rode o passo f. Nunca commite esse arquivo assim.

Mais detalhes (login, backup, lembretes): [DEPLOY.md](DEPLOY.md).
