# Tarefa feita não volta no mesmo dia

> Status: feita · Data: 2026-12-17 · PR: #83

## Por quê
"Uma tarefa que executei várias vezes ficava no Hoje, como se não sumisse. Eu estava ganhando XP à vontade com ela."

## O que muda
(Os dois primeiros itens entraram no PR #84; este PR traz o XP e o "Feita hoje".)
- O desafio escolhido em "Prefiro um desafio", depois de feito, sai do próximo passo. Na Meta de hoje ele aparece como feito.
- "Mais uma tarefa" nunca sugere uma tarefa já feita hoje.
- Concluir a mesma tarefa de novo no mesmo dia continua possível (fica registrado), mas não dá XP outra vez. O cartão mostra "Feita hoje".

## Regras
- XP só soma: nenhum XP já ganho é retirado.
- Vale por tarefa e por dia, no fuso da pessoa. No dia seguinte a tarefa volta a dar XP.
- Não muda pausas, experimentos, trilhas nem chefes.

## Fora de escopo
- Limitar quantas tarefas diferentes dão XP no dia.

## Pronto quando
- [x] Teste: desafio escolhido e feito hoje não volta como próximo passo, e a meta mostra feito.
- [x] Teste: a segunda conclusão da mesma tarefa no dia grava, com 0 XP.
