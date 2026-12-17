# Deploy no Cloudflare

**Estado:** Feito

## Para quê

Colocar o app no ar para o beta (George + 5–10 convidados), sem servidor para cuidar e sem custo.

## O que a pessoa vê e faz

- Abre o endereço workers.dev do site, entra com Google e usa o app.
- George configura as contas uma vez ([DEPLOY.md](../DEPLOY.md)); depois cada merge na `main` publica sozinho.

## Regras

- Deploy só roda depois do CI verde na `main` (ou à mão) e só com `DEPLOY_ENABLED = true`.
- Ordem: migrations → Hyperdrive → API → site → conferir `/health`.
- Segredos só em GitHub Secrets e Wrangler secrets; nada no código.
- Site com cabeçalhos de segurança (CSP, sem iframe, sem referrer completo).
- `/sw.js` nunca fica em cache.
- Hyperdrive sem cache de consultas (dados de cada pessoa).

## Fora do escopo

- Domínio próprio e publicar o OAuth do Google (fica para quando abrir para todos).
- Backup automático do banco (o Supabase já faz backup diário).

## Como sabemos que funciona

- O workflow termina conferindo `/health` da API.
- George entra com Google no endereço publicado.
