# Decisões técnicas

Uma linha por decisão, com o porquê. Detalhes na [Fase 3](https://claude.ai/artifact/PRxF3vrYK4T5uMPM9BhYuB).

| #   | Decisão                                                                                 | Por quê                                                                          |
| --- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| 1   | Next.js exportado como site estático, não Angular                                       | Mesma stack que já usamos; hospedagem grátis no Cloudflare, sem servidor de site |
| 2   | API separada em Hono no Cloudflare Workers                                              | Regras e dados fora do site; Hono roda em Workers e em Node                      |
| 3   | Conteúdo em arquivos no código, sem painel admin no MVP                                 | Menos telas e menos risco; mudar texto é um PR pequeno                           |
| 4   | Sem biblioteca de estado nem de componentes                                             | Poucas telas; design system próprio                                              |
| 5   | Ids gerados no aparelho                                                                 | Permitem offline e reenvio sem duplicar                                          |
| 6   | Endereço workers.dev no beta                                                            | Domínio próprio só ao abrir para todos                                           |
| 7   | TypeScript 6.0, não 7.0                                                                 | typescript-eslint ainda aceita só até 6.0                                        |
| 8   | Drizzle 0.45 (estável), não 1.0                                                         | A 1.0 ainda está em release candidate                                            |
| 9   | Fonte instalada pelo npm (Fontsource), não Google Fonts                                 | Nenhuma chamada a serviço externo ao abrir o app                                 |
| 10  | Casos de uso testados contra PGlite (Postgres real em memória), não repositórios falsos | Testa SQL, migrations e restrições de verdade, com a mesma velocidade            |
| 11  | `pnpm dev` da API roda em Node com PGlite; `dev:worker` roda no Wrangler                | Local sem nenhuma conta; o Worker usa Postgres via Hyperdrive                    |
| 12  | Site e API como Workers separados, deploy pelo GitHub Actions após CI verde             | Um lugar só (Cloudflare), nada publica com teste quebrado                        |
