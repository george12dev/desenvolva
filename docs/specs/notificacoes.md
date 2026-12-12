# Notificações no lugar dos sinais

> Status: feita · Data: 2026-12-12 · PR: #47 (substitui o "!" nas abas do PR #35)

## Por quê
Os "!" espalhados pelas abas viraram ruído e cobrança.

## O que muda
- Um sino no topo com um pontinho (sem número) quando há algo novo.
- Uma lista única: mentores, meta, missão, experimento, classe, mochila e o estado do lembrete.

## Regras
- Sem contador numérico. O pontinho some depois de ver e só volta com algo novo.
- Regras do que conta como "novo" ficam em `packages/shared/src/marks.ts`.

## Fora de escopo
- Push fora do app (isso é o lembrete da Meta de hoje).

## Pronto quando
- [x] Nenhuma aba mostra "!"; o sino lista tudo num lugar só.
