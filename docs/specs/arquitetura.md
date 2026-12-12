# Arquitetura (decisões técnicas)

> Status: feita · Data: 2026-12-12 · PRs: #44, #49, #51, #52, #54, #55

Os detalhes ficam em [../ARQUITETURA.md](../ARQUITETURA.md). Aqui só as regras que toda funcionalidade nova segue.

## Regras
- Todo dado passa pela API; o Supabase é só login. RLS ligado sem políticas.
- Toda ação não-GET roda em transação, com `Idempotency-Key` gravada primeiro.
- `loadState` é uma consulta só; a ação devolve `state` no resultado.
- Rota nova vai no arquivo do assunto em `apps/api/src/routes/`.
- Sem filas externas (lembretes em lotes no cron).
- Deploy só depois do CI verde.
- Conteúdo de produção vem do banco: mudar o seed não altera itens já existentes.

## Fora de escopo
- Trocar de provedor (Cloudflare + Supabase ficam).
