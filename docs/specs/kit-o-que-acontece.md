# Kit: "O que está acontecendo agora?"

> Status: feita · Data: 2026-12-14 · PR: #73

## Por quê
George: "o meu kit está com muita coisa e eu, quando preciso dele, não sei o que procurar." Num momento difícil a pessoa precisa chegar na técnica certa em poucos segundos.

## Como estava (contagem)
Ao abrir o Kit apareciam **20 a 21 coisas para escolher**, em 4 blocos com nomes diferentes:
| Bloco | Itens |
|---|---|
| Estou remoendo | 1 botão |
| Agora, num toque | 3 botões |
| Seus cartões | 1 linha (se houver cartões) |
| Por situação | 11 linhas |
| Por momento | 5 linhas |

Dentro de cada situação: 3 passos, 2–3 frases e 3 técnicas (cada técnica abre outra folha). São 3 níveis até a prática e duas listas de categorias (situação e momento) que se sobrepõem. Em todo o Kit há 21 técnicas.

## O que muda
- O Kit abre com **uma pergunta**: "O que está acontecendo agora?" e **5 respostas** do dia a dia, mais "Outra coisa":
  1. Meu coração disparou → situação "Ficar vermelho, tremer ou suar" · técnica **Respiração Âncora**
  2. Travei, deu branco → situação "Deu branco" · técnica **Pergunta Aberta**
  3. ~~Sinto que estão me olhando~~ → virou "Estou me vigiando, sinto que me olham", que abre o guia de 1 minuto ([habitos-do-dia-a-dia.md](habitos-do-dia-a-dia.md))
  4. Daqui a pouco tenho algo difícil → situação "Antes de um compromisso" · técnica **Dicotomia do Controle**
  5. Não paro de pensar numa coisa → abre direto o caminho [Estou remoendo](estou-remoendo.md)
- Tocar numa resposta mostra, na mesma folha: **1 técnica recomendada** com "Fazer agora", os 3 passos da situação e "Ver outras técnicas e frases" recolhido (as outras técnicas da situação, as mais praticadas primeiro). Botão "Voltar" para a pergunta.
- **Mais usadas primeiro**: o aparelho lembra quantas vezes cada resposta foi tocada e as mais tocadas sobem; a primeira ganha "você usa mais". Sem conta nem servidor (fica no aparelho).
- A técnica recomendada mostra a área dela, da lista única de 7 áreas.
- **"Outra coisa"** é uma linha recolhida que guarda tudo o que já existia: atalhos (Respirar, Sons ao redor, Um pensamento apareceu), Seus cartões, as 11 situações e os 5 momentos.
- Escolha: o mais simples. Nada de tela nova nem lista nova de categorias: as 5 respostas são atalhos para situações e técnicas que já existem.

## Regras
- Nada no Kit dá ou tira XP. Sem pontos, cadeados ou streaks.
- No máximo 6 opções na primeira tela.
- Linguagem acolhedora, sem conselho clínico, sem forçar exposição nem contato visual.
- Conteúdo no pacote `shared` (`kit-now.ts`).
- CVV 188 e SAMU 192 continuam visíveis no rodapé.

## Fora de escopo
- Favoritar técnica à mão.
- Mudar o conteúdo das situações ou técnicas.
- Editar pelo admin.

## Pronto quando
- [x] Ao abrir o Kit aparecem só a pergunta, 5 respostas e "Outra coisa" (fechada).
- [x] Tocar numa resposta mostra 1 técnica com "Fazer agora" e as outras recolhidas.
- [x] "Não paro de pensar numa coisa" abre o caminho Estou remoendo.
- [x] Teste garante que cada resposta aponta para uma situação e técnica que existem, a técnica está na situação, e a ordenação por uso.
