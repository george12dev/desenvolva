# Experimento em dois momentos

> Status: feita · Data: 2026-12-17 · PR: (passo 2 de docs/specs/tres-pilares.md)

## Por quê
George quer o experimento como núcleo do app: escolher uma situação real, dizer o que acha que vai acontecer,
o que faz para se proteger, experimentar algo diferente, viver, registrar e comparar. Havia 3 fluxos
(10 etapas, "Testar um hábito" com 4, "Contar como foi uma saída") e o desafio não virava experimento.

## O que muda
- Um experimento só, em dois momentos:
  - **Antes** (4 passos): situação, o que você acha que vai acontecer, como costuma se proteger (pode pular), o que vai experimentar.
  - **Depois** (3 passos): aconteceu o que imaginou?, o que aconteceu de fato (opcional), o que você leva disso.
- "Fazer depois" salva como planejado; "Já fiz, contar como foi" segue direto para o Depois.
- Nota 0–100 e "o que imaginou que pensaram" ficam em "Mais detalhes" (opcional). Desligada por padrão.
- Todo desafio ganha "Fazer como experimento": abre o Antes com a situação e o que tentar vindos do desafio.
- "Testar um hábito" virou o mesmo fluxo (o hábito é escolhido no passo 3). "Contar como foi uma saída" continua igual.

## Regras
- Concluir um experimento que veio de um desafio conta o desafio como feito, sem XP a mais (vale o XP do experimento).
- Experimentos antigos abrem no mesmo fluxo, no Depois. Nada é apagado.
- Coluna nova e opcional `experiments.activity_id` (migração 0023, só ADD COLUMN).

## Fora de escopo
- Tela Hoje e aba Experimentos (passos 3 e 5).
- Mudar valores de XP (passo 7).

## Pronto quando
- [x] e2e `habito-cartao.spec.ts`: experimento em dois momentos, data para amanhã, "testar de novo", desafio como experimento.
- [x] Teste da API: desafio como experimento cria a conclusão do desafio sem XP extra.
