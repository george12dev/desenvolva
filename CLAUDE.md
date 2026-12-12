# Instruções para o Claude

- Responda em português. George tem TDAH: prefira mudanças simples e textos curtos.
- **Toda funcionalidade nova começa por uma spec** em [docs/specs/](docs/specs/README.md): copie `_modelo.md`, preencha, adicione ao índice e só depois escreva código. Antes de mexer em algo existente, leia a spec dele.
- Siga os princípios de produto do [README](README.md#princípios-de-produto) (XP só soma, nada de XP por menos ansiedade, sem streaks).
- Arquitetura e regras técnicas: [docs/ARQUITETURA.md](docs/ARQUITETURA.md) e [docs/specs/arquitetura.md](docs/specs/arquitetura.md).
- Modo jogo e mundo aberto estão congelados: só correções.
- Antes de abrir PR: `pnpm lint`, `pnpm typecheck`, `pnpm test`.
