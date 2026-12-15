# Hábitos de proteção do dia a dia e "Contar como foi uma saída"

> Status: feita · Data: 2026-12-15 · PR: #78

## Por quê
George contou uma saída (shopping, mercado, farmácia, parque): escaneava o lugar, se vigiava o tempo todo, falava mais baixo, ficava tenso por dentro e achava que estavam olhando. Pediu algo para uso **individual** e um jeito fácil de registrar um relato assim depois.

## O que revisei antes
- **Testar um hábito**: as opções vêm do seed (12 itens). Faltavam escanear o lugar, se vigiar, falar mais baixo e ficar tenso. "Tentar parecer natural" já cobre "agir direitinho".
- **Medos prontos**: faltava "estão me olhando".
- **Registrar pensamento**: o Holofote já é sugerido por "olhando", mas não por "me olhar" ou "me observando".
- **Registrar depois**: só dava para contar uma saída como experimento planejado (largar um hábito) ou nas 10 etapas.

## O que muda
1. **Quatro hábitos novos** (`DAILY_HABITS`): "Escanear o lugar", "Me vigiar o tempo todo", "Falar mais baixo", "Ficar tenso, travado". Aparecem no Testar um hábito e no experimento completo, depois dos **seus hábitos mais registrados** (`habitOptions`).
2. **Medo pronto novo**: "Vão ficar me olhando" (6 no total).
3. **Holofote** também é sugerido por "me olhar", "me observando" e "olhando pra mim".
4. **Contar como foi uma saída** (Laboratório e Praticar, na mesma janela de hoje, 4 passos de toque): onde você foi, o que você fez para se proteger (vários), o que achou que ia acontecer, aconteceu? e o que você leva (opcional). Fica gravado como experimento concluído (`tryBehavior` = "Fui mesmo assim"). Os hábitos entram em "Como você mais se protege" e passam a ser as primeiras opções do Testar um hábito. No detalhe, "Testar de novo" abre o Testar um hábito no mesmo lugar.

## Regras
- Nada de casal ou de outra pessoa: tudo é sobre a pessoa sozinha.
- Mesmo XP de um experimento concluído; não dá XP de "largar um hábito" (ninguém largou nada). Nada tira XP.
- Sem tela nova: tudo abre na janela de baixo, como o Testar um hábito.
- Texto simples, sem "previsão" nem "comportamento de segurança".

## Fora de escopo
- Mudar os hábitos já salvos no banco (Admin continua mandando no seed).
- Sugerir sozinho qual hábito largar na próxima.

## Pronto quando
- [x] Teste: `habitOptions` põe os seus hábitos primeiro, depois os do dia a dia, sem repetir.
- [x] Teste: `FEAR_OPTIONS` tem "Vão ficar me olhando" e no máximo 6.
- [x] Teste: "acho que podem estar me observando" sugere o Holofote.
- [x] Teste: um relato de saída é reconhecido e não é teste de hábito.
- [x] Laboratório: "Contar como foi uma saída" grava em 4 passos.
