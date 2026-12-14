# Lembrar das provas na hora de tentar de novo

> Status: feita · Data: 2026-12-14 · PR: #75

## Por quê
Da pesquisa de evidência, George só quis esta: "Lembrar das provas na hora de tentar de novo". O app já guarda se o que a pessoa temia aconteceu, mas isso só aparece na Evolução, longe do momento de planejar (ideia de expectativa violada, Craske).

## O que muda
- **Ao repetir uma situação** (teste de hábito ou experimento completo), na pergunta "o que você acha que vai acontecer", aparece um cartão pequeno **"Você já testou isso"**: o que você imaginou da última vez, o que aconteceu e a frase que você levou. Com mais de uma vez: "Nas N vezes, o que você temia aconteceu por inteiro em X."
- "Repetir" = a situação escrita é a mesma de um experimento concluído (sem diferença de maiúsculas e acentos, ou uma contém a outra).
- Na escolha da situação, as 2 últimas situações que você já testou aparecem primeiro entre as opções prontas (continua no máximo 6).
- No detalhe de um experimento concluído, um botão **"Testar de novo"** abre o teste com a mesma situação.

## Regras
- Sem tela nova: só um cartão dentro do passo que já existe.
- Texto simples, sem "previsão", "crença" ou "evidência".
- Só mostra experimentos concluídos com resposta em "aconteceu?". Nada muda em XP nem nos dados.
- O cartão só informa: nenhum texto de cobrança ou de "você deveria".

## Fora de escopo
- As outras sugestões do doc de pesquisa (ver-se de fora, pesquisa rápida, aviso da quinzena, pausa de novidades).
- Mostrar provas de situações diferentes.

## Pronto quando
- [x] Teste: `pastProof` acha a situação repetida (acentos, maiúsculas, uma dentro da outra) e conta as vezes que aconteceu por inteiro.
- [x] Teste: sem experimento concluído na mesma situação, não aparece nada.
- [x] e2e: concluir um teste de hábito, tocar "Testar de novo" e ver "Você já testou isso" com o que imaginou.
