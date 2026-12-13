# Registrar pensamento começando pelo que você pensou

> Status: feita · Data: 2026-12-13 · PR: #66, #67

## Por quê
George: "o registro de pensamento não tá tão legal", "às vezes sinto que não se encaixam". Hoje a primeira tela obriga a escolher 1 de 14 monstros, diz "se ficar em dúvida, qualquer um serve" e não tem "Outro". Quem não acha o monstro certo trava ou escolhe qualquer um.

## Análise (fluxo de antes)
| Passo | Problema |
|---|---|
| 1ª tela: grade de 14 monstros | Obrigatório, muitas opções, nenhuma pode encaixar. "Qualquer um serve" tira o sentido da escolha. |
| Pergunta ao concluir ("Algum destes apareceu?") | "Foi outro" levava de volta à grade de 14. |
| Passo 2 "Como você respondeu" | Obrigava a classificar a resposta em 1 de 3 jeitos antes de escrever; muitas vezes nenhum encaixa (ex.: a pessoa ainda não respondeu nada). |
| Passo 1 "O pensamento" | Vinha **depois** do monstro e era opcional. O mais importante ficava em segundo plano. |

## O que muda
- O registro abre direto em **"O que passou na sua cabeça?"** (texto livre). Nada para escolher antes.
- Logo abaixo, **"Parece com algum destes?" (opcional)**: o app sugere até 3 monstros pelas palavras do texto (ex.: "todo mundo", "e se", "deveria"). Sem palavra reconhecida, mostra só "Ver todos os padrões" recolhido. **"Não sei / nenhum"** fica marcado por padrão.
- Passo 2 vira **"Sua resposta"**: um campo só, "O que você diria a um amigo que pensasse isso?". Acabou a escolha obrigatória entre 3 jeitos ("Pensei de outro jeito / Fiz mesmo assim / Nem aconteceu"), que George achou estranha. Os 3 viram **começos de frase opcionais** (toque escreve "Fiz mesmo assim: " no campo); o tipo guardado vem do começo usado, sem começo = "Outro jeito de ver". A carta guarda só a frase, sem o começo.
- Sem monstro: o registro é guardado como **pensamento livre**, com o mesmo XP de reflexão. Não vira carta (carta é de monstro).
- Na pergunta ao concluir, "Foi outro" vira **"Outro pensamento"** e abre o registro livre.
- Quando já vem de um monstro (ficha do Bestiário, pergunta ao concluir, Remoedor), o monstro já vem marcado e dá para trocar ou tirar.

## Regras
- Monstro é sempre opcional. Nenhuma tela obriga a escolher.
- Sugestão é só por palavras (determinística, sem IA).
- Mesmo XP com ou sem monstro (limite de 3 por dia continua).
- Diário em PDF mostra "Pensamento" quando não tem monstro (já fazia).

## Fora de escopo
- Mudar os 14 monstros ou o Bestiário.
- Juntar as 4 entradas de "Registrar pensamento" num lugar só.

## Pronto quando
- [x] Abrir "Registrar pensamento" mostra o campo de texto primeiro, sem grade de monstros.
- [x] Dá para registrar sem monstro e ganhar XP de reflexão.
- [x] Escrever "todo mundo está olhando" sugere o Holofote.
- [x] Passo 2 sem escolha obrigatória: um campo e começos de frase opcionais.
- [x] Teste da API aceita registro sem monstro e não cria carta.
