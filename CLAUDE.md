# Instruções para o Claude

- Responda em português. George tem TDAH: prefira mudanças simples e textos curtos.
- **Este app foi recomeçado do zero.** Não reaproveite código, telas, conteúdo nem gamificação do app antigo (guardado na branch `app-antigo`).
- **Toda funcionalidade nova começa por uma spec** em [docs/specs/](docs/specs/README.md): copie `_modelo.md`, preencha, adicione ao índice e só depois escreva código.
- Siga os [princípios de produto](README.md#princípios-de-produto). Nunca: pontos, sequência de dias, nota de ansiedade, notificação que cobra.
- Decisões técnicas ficam em [docs/decisoes/](docs/decisoes/README.md). Privacidade em [docs/PRIVACIDADE.md](docs/PRIVACIDADE.md).
- Regras do produto ficam em `packages/core` (sem dependência de banco ou tela). Conteúdo em `packages/content`, com ids que nunca mudam.
- Nunca registre em log o texto que a pessoa escreveu, e-mail ou corpo de requisição.
- Antes de abrir PR: `pnpm check` e, se mexeu em tela, `pnpm --filter @desenvolva/web build && pnpm e2e`.
