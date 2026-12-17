# Simplificar: tirar da frente o que não ajuda

> Status: feita · Data: 2026-12-17 · PR: (passo 6 de [tres-pilares.md](tres-pilares.md))

## Por quê
George achou o app com coisa demais. Com os pilares e as abas novas, algumas coisas ficaram sem lugar ou vão contra
o pilar 1 (participar, não fiscalizar).

## O que muda
- A pergunta **"Quanto você ficou se vigiando?"** não aparece mais ao concluir desafios (decisão de George, 17/12).
  O cartão na Evolução só aparece para quem já tem respostas: o histórico fica.
- O interruptor **Modo jogo** sai do Perfil (o modo jogo está congelado). Quem já tinha ligado ainda vê, para poder desligar.
- Textos de conteúdo que citavam o **Laboratório** passam a citar a aba **Experimentos** (c1, c2, c3, l8, s7),
  pela migração 0025, só onde o texto ainda é o original.

## Regras
- Nada apagado: respostas antigas, o modo jogo e o código ficam.
- Para religar a pergunta: `WATCH_ASK_ON` em `packages/shared/src/watch.ts`.

## Fora de escopo
- Calendário e "Atividades por semana" da Evolução (passo 8).
- Tabela de XP (passo 7).

## Pronto quando
- [x] Concluir "Deixar o olhar passear" não mostra a pergunta (e2e).
- [x] Migração 0025 troca o texto original e não mexe em texto editado (teste da API).
