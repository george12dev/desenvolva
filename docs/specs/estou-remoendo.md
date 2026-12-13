# Caminho "Estou remoendo" no Kit

> Status: feita · Data: 2026-12-13 · PR: #64

## Por quê
George quer uma saída clara quando fica remoendo pensamentos (ex.: "o humor de alguém mudou comigo e fico imaginando o pior"). Hoje as peças estão espalhadas: monstro Remoedor no Bestiário, situação "Depois: repassando a cena" no Kit, Respirar e mindfulness. "Tem que ser claro."

## Análise (onde o tema estava)
| Peça | Onde | O que acontece agora |
|---|---|---|
| Situação "Depois: repassando a cena na cabeça" | Kit › Por situação | **Sai** da lista. O conteúdo vira o caminho. |
| Monstro Remoedor | Bestiário e "Registrar pensamento" | Fica. É o passo 3 ("escrever em uma frase"). Na ficha do Remoedor, um botão leva ao caminho. |
| Respirar 3 min | Kit › Agora, num toque | Fica. O passo 2 traz 1 minuto de respiração dentro do caminho, sem sair dele. |
| Momento "Depois" (técnicas) | Kit › Por momento | Fica, para quem quer as técnicas. |

## O que muda
- No Kit, logo no topo e visível com tudo recolhido, um botão destacado **"Estou remoendo"** ("3 passos para sair do loop").
- Ele abre uma folha com **3 passos, um por tela** ("Passo 1 de 3"), com "Voltar" e "Próximo":
  1. **Dê nome.** "Estou remoendo." Escolha sobre o que é: *Algo que já aconteceu* · *Algo que pode acontecer* · *Alguém ou uma relação* · *Não sei / várias coisas*. Aparece: o fato, a história que a cabeça conta, 3 outras explicações e uma frase para dizer a si.
  2. **Acalme o corpo.** 1 minuto de respiração ali mesmo (círculo que respira, sem sair do caminho). Pode pular.
  3. **Feche o ciclo.** Duas saídas: *Escrever em uma frase o que aprendi* (abre o registro do Remoedor) ou *Mudar de atividade* (5 ideias curtas). Se voltar a girar: marque um horário curto para pensar nisso depois, ou repita o caminho.

## Regras
- O caminho em si não dá nem tira XP. Só o registro do pensamento (passo 3, opcional) conta, como já contava.
- Linguagem acolhedora, sem conselho clínico, sem forçar conversa. "Perguntar à pessoa" aparece como opção, nunca como tarefa.
- Exemplos genéricos, que servem para muita gente. **Atualização (2026-12-13):** George lembrou que outras pessoas vão usar o app; os assuntos deixaram de partir do exemplo dele (humor de alguém) e cobrem qualquer pensamento que fica girando (trabalho, saúde, família, erro, futuro), com "Não sei / várias coisas" para quando não dá para nomear.
- Conteúdo no pacote `shared` (`rumination.ts`).
- Não mexe no Hoje nem na Evolução.

## Fora de escopo
- Lembrete ou agenda real para o "horário de pensar depois".
- Editar o caminho pelo admin.

## Pronto quando
- [x] Com o Kit recolhido, o botão "Estou remoendo" aparece antes de tudo.
- [x] O caminho mostra um passo por vez, "Passo N de 3".
- [x] A situação "repassando a cena" não está mais em "Por situação" (11 situações).
- [x] Teste garante 4 assuntos genéricos com fato, história, 3 outras explicações e frase; e 5 ideias para mudar de atividade.
