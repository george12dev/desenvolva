# Abas novas: Hoje, Experimentos, Praticar e Você

> Status: feita · Data: 2026-12-17 · PR: (passo 5 de [tres-pilares.md](tres-pilares.md))

## Por quê
George escolheu (17/12) quatro abas: Hoje, Experimentos, Praticar e Você. O experimento é o motor dos três pilares,
então ganha aba própria. Trilhas e RPG deixam de ser abas: Trilhas é prática, e o RPG fica em Você.

## O que muda
- Barra de baixo: **Hoje** (/), **Experimentos** (/laboratorio/), **Praticar** (/treinar/), **Você** (/evolucao/).
- Praticar ganha a parte **Trilhas** (a página /mapa/ com a faixa de Praticar). O Laboratório sai da faixa de Praticar,
  porque virou a aba Experimentos.
- Você junta **Evolução**, **Personagem** (ou Jornada, com o RPG discreto) e **Perfil e ajustes**, com uma faixa para trocar.
- O tour passa a ter 6 passos e fala das abas novas.
- Textos do app que citavam "Laboratório" e "aba Trilhas" passam a citar "Experimentos" e "Praticar › Trilhas".

## Regras
- Todo endereço antigo continua funcionando (/mapa/, /jornada/, /laboratorio/, /perfil/, ?tab=...).
- Nada muda no banco nem no XP.
- O ícone de perfil no topo continua levando ao Perfil.

## Fora de escopo
- Textos de conteúdo já no banco que dizem "Laboratório" (tarefas c1, lições): mudam por migração no passo 6.
- Esconder o modo jogo, editor de XP e outros ajustes (passo 6).

## Pronto quando
- [x] A barra mostra Hoje, Experimentos, Praticar e Você, e cada página antiga acende a aba certa (e2e).
- [x] Praticar › Trilhas abre as trilhas; Você mostra Evolução, Personagem e Perfil (e2e).
