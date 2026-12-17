# Privacidade

Rascunho; completa no passo 7 da Fase 4.

- **Coletamos o mínimo:** nome e e-mail ficam só no login (Supabase Auth). O banco do app guarda o id da pessoa e o que ela escreveu nos experimentos.
- **Dados sensíveis:** registros sobre emoções podem ser dados de saúde (LGPD). Pedimos aceite explícito, com versão. Só maiores de 18 anos.
- **Logs sem conteúdo:** só rota, status e tempo.
- **Métricas anônimas:** contadores por dia, sem id de pessoa.
- **Exportar e apagar** pelo próprio app, a qualquer momento.
- **Sem anúncios, sem rastreadores, sem IA lendo registros.** Nada vai para serviços além de Supabase e Cloudflare.
