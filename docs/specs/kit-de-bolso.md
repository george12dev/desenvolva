# Kit de bolso recolhido e com mais situações

> Status: feita · Data: 2026-12-12 · PR: #

## Por quê
George: "o kit de bolso é uma ideia genial! Só acho que ele tem que vir colapsado e trazer mais dicas, situações e exemplos." E depois: "acho que o kit bolso tem até que ter um destaque a mais".

## O que muda
- O Kit abre **recolhido**: no topo ficam só os 3 atalhos de um toque (Respirar, Sons ao redor, Um pensamento apareceu).
- Abaixo, duas listas de linhas curtas que abrem ao tocar, **uma de cada vez**:
  - **Por situação** (11; o antigo "replay depois" virou o caminho [Estou remoendo](estou-remoendo.md)): chegar num lugar cheio, conversa com quem conhece pouco, deu branco, falar em grupo, apresentar, ligação, ser observado, ficar vermelho/tremer, pedir ou dizer não, mensagem sem resposta, antes de um compromisso. Cada uma traz 3 passos curtos, frases prontas e as técnicas que ajudam.
  - **Por momento** (as 5 que já existiam: antes, ansiedade, lugar com gente, conversa, depois), com as técnicas.
- As runas (suas respostas do Bestiário) ficam numa linha recolhida.
- Cada técnica ganha mais 2 exemplos (3 no total), mostrados na folha da técnica.
- Rodapé do Kit: CVV 188 e SAMU 192.
- **Destaque**: botão "Kit" no topo de toda página (ao lado do sino), e o cartão "Momento difícil? Kit de bolso" do Início ganha cor própria. Nenhum cartão novo nas telas.

## Regras
- Nada no Kit dá ou tira XP. Sem pontos, sem cadeados.
- Linguagem acolhedora, sem conselho médico ou clínico, sem forçar exposição nem contato visual.
- Exemplos e frases servem para muitas pessoas (nada de exemplo por monstro).
- Conteúdo fica no catálogo do pacote `shared` (`kit-situations.ts` e `rpg-skills.ts`), chega ao ar com o deploy.

## Fora de escopo
- Editar o Kit pelo admin.
- Novas técnicas ou novas práticas.

## Pronto quando
- [x] Ao abrir o Kit, nenhuma situação ou momento aparece aberto.
- [x] Tocar numa situação mostra passos, frases e técnicas; abrir outra fecha a anterior.
- [x] O botão "Kit" do topo abre o Kit de qualquer página.
- [x] Teste garante 11 situações com 3 passos, frases e técnicas válidas, e 3 exemplos por técnica.
