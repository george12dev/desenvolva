# Desenvolva

**Menos preocupação. Mais vida.**

Um guia para pequenos experimentos na vida real: escolher uma situação, tentar uma mudança pequena e perceber o que aconteceu. O app prepara e ajuda a aprender; a mudança acontece fora dele.

Este é o Desenvolva reconstruído do zero (dez/2026). Nada de código, telas, banco ou conteúdo do app anterior é reaproveitado.

## Princípios de produto

- **A vida real é o centro.** Pouco tempo no app, mais tempo vivendo.
- **Sucesso = participar**, não sentir menos ansiedade. Nunca medimos ansiedade.
- **Nada de novo automonitoramento.** Sem notas de 0 a 10, sem "quanto você se vigiou".
- **Evolução sem culpa.** Sem sequência de dias, sem pontos, sem perder nada por ficar longe.
- **Gamificação discreta:** só marcos pessoais.
- **Não é terapia.** Sem diagnóstico, sem promessa de cura. Ajuda profissional sempre visível (CVV 188).

## Como rodar

Requisitos: Node 22 e pnpm 10.

```bash
pnpm install
pnpm dev          # site em http://localhost:3000 e API em http://localhost:8787 (banco local, login de teste)
pnpm check        # lint + formatação + tipos + testes
pnpm --filter @desenvolva/web build && pnpm e2e   # testes de fluxo
```

## Colocar no ar

Passo a passo das contas em [docs/DEPLOY.md](docs/DEPLOY.md). Depois de configurado, cada merge na `main` com CI verde publica sozinho.

## Estrutura

```
apps/web        site Next.js (exportação estática, PWA)
apps/api        API Hono no Cloudflare Workers
packages/core   regras do produto e contratos (Zod)
packages/content objetivos, experiências, ferramentas e textos
e2e/            testes Playwright
docs/           specs, decisões técnicas e privacidade
```

Documentos de concepção: [Fase 1, produto](https://claude.ai/artifact/VUM4FX6Q6sQMePS9TWCo2p) · [Fase 2, design](https://claude.ai/artifact/34pozLsa838ojXaziNyeYe) · [Fase 3, arquitetura](https://claude.ai/artifact/PRxF3vrYK4T5uMPM9BhYuB).
