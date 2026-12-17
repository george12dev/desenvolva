# DESENVOLVA

*Menos preocupação. Mais vida.*

Plataforma de desenvolvimento pessoal, com identidade de RPG, para pensar menos em como você está sendo visto e participar mais da própria vida. Três pilares organizam tudo: **liberdade para ser você**, **confiança e espontaneidade** e **relação consigo mesmo** (veja [docs/specs/tres-pilares.md](docs/specs/tres-pilares.md)). O centro são experimentos na vida real. Você ganha XP por **experimentar e agir**, nunca por sentir menos ansiedade. Nada é perdido em dias sem prática.

> O DESENVOLVA é uma ferramenta de prática e reflexão. Não substitui psicoterapia, não faz diagnóstico e não promete cura.

## Arquitetura

```
apps/
  web/      app de quem usa: Next.js (estático) + PWA  →  Vercel (grátis)
  admin/    edição de conteúdo: Next.js (estático)     →  Vercel, projeto separado (grátis)
  api/      Hono + Drizzle + Postgres                  →  Cloudflare Workers (grátis)
packages/
  shared/   tipos, regras do jogo, validação, conteúdo inicial, importação do v1
  kit/      login, cliente da API, ícones, abas e tema visual (usados por web e admin)
```

- **Banco e login:** Supabase (Postgres + Auth com Google e e-mail/senha).
- O frontend usa o Supabase **só para login**. Todos os dados passam pela API, que confere o token, filtra por usuário e grava cada XP como transação auditável.
- **RLS** fica ligado em todas as tabelas, sem políticas: a chave anônima do Supabase não lê nenhum dado.
- **Conteúdo dinâmico:** missões, práticas, lições, estoicismo e reflexões ficam na tabela `content_items`, editáveis no app de administração (`apps/admin`), que fica separado do app de quem usa. Atributos, níveis, regiões, tipos de XP e conquistas ficam no código (`packages/shared/src/seed.ts`), porque as regras dependem deles.

Mais detalhes em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Specs

Toda funcionalidade nova começa por uma spec curta em [docs/specs/](docs/specs/README.md), antes do código. As decisões já tomadas estão lá.

## Rodar localmente (sem nenhuma conta)

Requisitos: Node 20.9 ou mais novo (22 recomendado) e pnpm 10 (`corepack enable`).

```bash
pnpm install
pnpm dev:local
```

Isso sobe a API com um Postgres embutido (PGlite, salvo em `apps/api/.data/`) o app em http://localhost:3000 e o admin em http://localhost:3001. Sem as variáveis do Supabase, os dois entram em **modo local** com um usuário de desenvolvimento, que também é administrador. Para zerar os dados, apague `apps/api/.data/`.

### Com um Postgres de verdade (Docker)

Se quiser um banco igual ao de produção (Postgres 17, o mesmo do Supabase), com dados que você pode abrir em qualquer cliente SQL, use o Docker:

```bash
pnpm dev:docker
```

Isso sobe o Postgres pelo `docker-compose.yml`, espera ficar pronto e roda a API e o frontend. A API aplica as migrações e o conteúdo inicial sozinha. O login continua sendo o do modo local.

| Comando | O que faz |
| --- | --- |
| `pnpm db:up` | Só sobe o banco |
| `pnpm db:down` | Para o banco (os dados ficam guardados) |
| `pnpm db:reset` | Apaga os dados e sobe o banco vazio |
| `pnpm db:psql` | Abre o `psql` dentro do banco |

Conexão para um cliente SQL (TablePlus, DBeaver, etc.): `postgres://desenvolva:desenvolva@localhost:54329/desenvolva`. A porta é 54329 para não brigar com outro Postgres que você já tenha na 5432.

O PGlite continua sendo o padrão do `pnpm dev:local` porque não precisa de nada instalado. A API escolhe o banco assim: com `DATABASE_URL` definida usa esse Postgres, sem ela usa o PGlite.

## Testes

```bash
pnpm test        # regras do jogo + API com Postgres em memória
pnpm typecheck
pnpm e2e         # interface no navegador (Playwright): fluxos, fila offline, teclado e acessibilidade (axe)
```

Na primeira vez, instale o navegador dos testes com `pnpm exec playwright install chromium`. O CI roda tudo isso a cada PR.

## Colocar no ar (tudo no plano gratuito)

> Caminho automático: o GitHub Actions publica API, app e admin no Cloudflare e cuida de migrações, Hyperdrive, backup diário e do ping que evita a pausa do Supabase. Veja [docs/DEPLOY.md](docs/DEPLOY.md). Os passos abaixo são o caminho manual.

### 1. Supabase (banco e login)

1. Crie um projeto em [supabase.com](https://supabase.com), de preferência na região São Paulo.
2. Em **Project Settings → API**, anote a `Project URL`, a chave `anon` e a `service_role`.
3. Em **Project Settings → Database → Connection string**, anote:
   - a conexão **Transaction pooler** (porta 6543), usada pela API;
   - a conexão **direta** ou **Session pooler** (porta 5432), usada nas migrações.
4. Em **Authentication → Providers**:
   - **Email**: deixe ativado. O app usa e-mail e senha, não link mágico.
   - **Google**: crie um OAuth Client no [Google Cloud Console](https://console.cloud.google.com/apis/credentials) (tipo "Aplicativo da Web"), com o redirect `https://SEU-PROJETO.supabase.co/auth/v1/callback`. Cole o Client ID e o Secret no Supabase.
5. Em **Authentication → URL Configuration**, coloque a URL do frontend em *Site URL* e adicione `http://localhost:3000/**` e `https://SEU-APP.vercel.app/**` em *Redirect URLs*.

> Projetos gratuitos do Supabase pausam depois de 7 dias com pouca atividade e avisam por e-mail antes. Usar o app regularmente já evita isso.

### 2. Criar as tabelas e o conteúdo

```bash
cp apps/api/.dev.vars.example apps/api/.env   # preencha DATABASE_URL e DATABASE_URL_DIRECT
pnpm db:migrate
pnpm db:seed
```

### 3. API no Cloudflare Workers

```bash
cd apps/api
npx wrangler login
npx wrangler secret put DATABASE_URL               # conexão do pooler (porta 6543)
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY  # opcional: exclui o login junto com a conta
pnpm deploy
```

Em `wrangler.toml` (ou no painel do Cloudflare), ajuste:

- `WEB_ORIGIN`: as URLs do app e do admin, separadas por vírgula, como `https://desenvolva.vercel.app,https://desenvolva-admin.vercel.app`.
- `ADMIN_EMAILS`: seu e-mail, para liberar o admin.

Opcional e recomendado: crie um **Hyperdrive** apontando para o banco e descomente o bloco `[[hyperdrive]]`, para conexões mais rápidas.

Alternativa sem Cloudflare: `pnpm --filter @desenvolva/api start:node` roda a mesma API em Node (Render, Fly.io, VPS).

### 4. Frontend no Vercel

1. Importe o repositório no [Vercel](https://vercel.com/new) e defina **Root Directory** como `apps/web`.
2. Configure as variáveis de ambiente:
   - `NEXT_PUBLIC_API_URL`: a URL do Worker, como `https://desenvolva-api.SEU-USUARIO.workers.dev`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Faça o deploy. Como o frontend é estático, ele também roda no Cloudflare Pages ou no Netlify.

### 4b. Admin no Vercel (projeto separado)

1. No Vercel, importe o mesmo repositório de novo, agora com **Root Directory** `apps/admin`.
2. Use as mesmas três variáveis do frontend.
3. Inclua a URL do admin em `WEB_ORIGIN` na API e em **Authentication → URL Configuration → Redirect URLs** no Supabase.
4. Entre com uma conta cujo e-mail esteja em `ADMIN_EMAILS`. A conta é criada pelo app normal; o admin não tem cadastro.

### Lembretes (opcional)

Os lembretes usam Web Push, que é grátis e funciona com o app fechado. Para ligar:

1. Gere as chaves VAPID: `npx @pushforge/builder vapid`.
2. Na API, defina `VAPID_PUBLIC_KEY` e `VAPID_CONTACT` em `wrangler.toml` e o segredo `VAPID_PRIVATE_JWK` (o JSON da chave privada) com `npx wrangler secret put VAPID_PRIVATE_JWK`.
3. O cron do `wrangler.toml` roda a cada 15 minutos e envia no máximo um lembrete por dia, no horário que a pessoa escolheu, e só se ela ainda não praticou no dia.

No iPhone, as notificações só funcionam com o app adicionado à Tela de Início (iOS 16.4 ou mais novo).

### 5. Trazer os dados da versão anterior

Na versão anterior (artifact), abra **Perfil → Copiar JSON** ou **Baixar JSON**. No novo app, vá em **Perfil → Importar da versão anterior**, ou use o link da tela de boas-vindas. Dados de demonstração ficam de fora, e importar de novo não duplica nada.

## Erros e limites

- **Erros**: a API registra erros em JSON no log (no Cloudflare, aparecem em **Workers Logs**, ligado no `wrangler.toml`). Erros do navegador, do app e do admin, chegam pela rota `/v1/client-errors`. Para receber tudo no [Sentry](https://sentry.io) (plano grátis), defina o segredo `SENTRY_DSN`.
- **Limite de pedidos**: 60 ações por minuto por pessoa e 30 relatórios de erro por minuto por IP, usando o Rate Limiting do Cloudflare (grátis). Uso normal fica muito abaixo disso; quem passar recebe uma mensagem pedindo para tentar de novo em um minuto.
- **Conteúdo editado no admin** chega a todos em poucos segundos: a API confere uma versão do conteúdo no banco e o navegador revalida com ETag.

## Sem internet

O app abre sem conexão com a última cópia dos seus dados. O que você registrar fica guardado no aparelho e é enviado quando a internet volta, com a hora em que aconteceu. Cada envio leva uma chave única, então reenviar não duplica nada.

## Princípios de produto

- XP só soma. Nada é retirado por pausas, dias difíceis ou atividades não feitas.
- Nenhum XP por "menos ansiedade" ou "menos medo". As notas de autoestima e confiança nunca influenciam o XP.
- Sem streaks. A evolução mostra dias com prática como retrato, não como meta.
- Níveis pedem experiências (experimentos, práticas, aprendizados), nunca estados emocionais.
- Sem exposição forçada nem contato visual forçado.
- Nenhum texto protegido de livros: só resumos originais.

Pergunta-guia: *esta funcionalidade ajuda a viver com mais liberdade, ou só aumenta o automonitoramento?*
