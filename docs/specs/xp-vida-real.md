# XP da vida real

> Status: feita · Data: 2026-12-17 · PR: (passo 7 de [tres-pilares.md](tres-pilares.md))

## Por quê
George escolheu (17/12) uma nova tabela de XP: agir na vida real vale mais que ler ou refletir.
XP continua só somando e nunca premia sentir menos ansiedade, sequência ou execução perfeita.

## O que muda
| Tipo | Antes | Agora |
|---|---|---|
| Experimento na vida real | 40 | 50 |
| Prática no mundo real (tarefa ou desafio) | 25 | 30 |
| Largar de propósito um hábito de proteção | 30 | 20 |
| Atenção plena | 20 | 15 |
| Registro de aprendizado | 20 | 15 |
| Reflexão | 15 | 10 |
| Leitura | 15 | 5 |

- Nível 5 (Autônomo) pede só "Concluir 6 experimentos": saem "5 itens no Inventário" e "Estudar 4 conteúdos",
  que não são ação na vida real.
- Uma tabela só, no código. O editor de valores de XP sai do Perfil, e valores salvos antes em `profiles.xp_config`
  ficam no banco sem uso.

## Regras
- Vale só daqui para frente: o XP já ganho não muda.
- Nível nunca desce (o maior nível alcançado fica guardado).

## Fora de escopo
- Conquistas e RPG (congelados).

## Pronto quando
- [x] Testes da API com os valores novos (concluir tarefa, experimento, leitura).
- [x] Ninguém muda a tabela pelo app, nem o admin (teste da API).
