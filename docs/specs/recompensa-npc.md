# Receber a recompensa conclui a missão

> Status: feita · Data: 2026-12-12 · PR: #59

## Por quê
"A próxima conversa da Instrutora Nina, depois de receber a recompensa, não faz nada. O ideal era concluir a missão e pronto."

## O que muda
- Depois de "Receber a recompensa", a janela mostra o item ganho e um só botão: **Concluir missão**, que fecha.
- Sai o botão "<NPC>: próxima conversa". A conversa seguinte (se houver) continua aparecendo com "!" no Mapa e no Início, como qualquer outra.

## Regras
- Receber a recompensa encerra a missão: no diário ela fica "Missão concluída".
- Nada aqui dá ou tira XP.

## Fora de escopo
- Mudar a ordem do guia ou os textos das conversas.

## Pronto quando
- [x] Teste e2e `e2e/npc-recompensa.spec.ts`: recebe a recompensa da Nina, toca "Concluir missão", a janela fecha e o diário mostra a missão concluída.
