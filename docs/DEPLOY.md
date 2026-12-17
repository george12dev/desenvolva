# Colocar no ar

O deploy roda sozinho no GitHub Actions depois do CI verde na `main`. Ele fica **desligado** até você criar a variável `DEPLOY_ENABLED = true`.

O que ele faz, em ordem: migrations no banco, cria o Hyperdrive (se faltar), publica a API, publica o site e confere `/health`.

## O que só você pode fazer (uma vez)

### 1. Supabase (projeto novo)

1. Crie um projeto novo, região **São Paulo**. O banco do app antigo fica como está.
2. **Settings › API**: desligue a **Data API** (o app só fala com o banco pela nossa API).
3. **Settings › JWT Keys**: use chaves assimétricas (padrão em projetos novos).
4. **Authentication › Providers › Google**: ligue e cole o Client ID e o Secret do passo 2.
5. **Authentication › URL Configuration**: Site URL = endereço do site (passo 3). Em Redirect URLs, adicione o mesmo endereço com `/**` no fim.
6. Anote: URL do projeto, chave `anon` (publishable), chave `service_role` (secret) e a connection string do **Session pooler** (porta 5432).

### 2. Google (cliente OAuth novo)

1. Google Cloud › APIs e serviços › Credenciais › Criar ID do cliente OAuth › Aplicativo da Web.
2. URI de redirecionamento autorizado: `https://<ref-do-projeto>.supabase.co/auth/v1/callback`.
3. Tela de consentimento em modo teste: adicione os e-mails do beta como usuários de teste.

### 3. Endereços (workers.dev)

- Site: `https://desenvolva-app.<seu-subdominio>.workers.dev`
- API: `https://desenvolva-app-api.<seu-subdominio>.workers.dev`

O subdomínio aparece em Cloudflare › Workers & Pages.

### 4. GitHub › Settings › Secrets and variables › Actions

**Secrets**

| Nome                        | Valor                                                              |
| --------------------------- | ------------------------------------------------------------------ |
| `CLOUDFLARE_API_TOKEN`      | Token com "Workers Scripts: Edit" e "Hyperdrive: Edit"             |
| `CLOUDFLARE_ACCOUNT_ID`     | Id da conta Cloudflare                                             |
| `DATABASE_URL`              | Connection string do Session pooler, com a senha do banco          |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave `service_role` (só a API usa, para apagar o login da pessoa) |

**Variables**

| Nome                | Valor                       |
| ------------------- | --------------------------- |
| `SUPABASE_URL`      | `https://<ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | Chave `anon`                |
| `API_URL`           | Endereço da API             |
| `WEB_URL`           | Endereço do site            |
| `DEPLOY_ENABLED`    | `true`                      |

Lembrete: com o repositório privado, o Actions não inicia (cobrança da conta). Deixe público enquanto o deploy roda.

### 5. Primeiro deploy

Actions › Deploy › **Run workflow**. Depois, cada merge na `main` publica sozinho.

## Se algo falhar

- **Migrations**: confira a `DATABASE_URL` (Session pooler, porta 5432).
- **Hyperdrive**: o token precisa da permissão "Hyperdrive: Edit".
- **Login volta para a tela de entrar**: confira Site URL e Redirect URLs no Supabase.
- **Erro de CORS**: `WEB_URL` precisa ser exatamente o endereço do site, sem `/` no fim.
