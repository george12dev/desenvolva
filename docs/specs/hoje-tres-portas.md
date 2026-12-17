# Hoje: uma pergunta e 3 portas

> Status: feita · Data: 2026-12-17 · PR: (passo 3 de docs/specs/tres-pilares.md)

## Por quê
George quer abrir o app e entender rápido o que pode fazer naquele momento (Identificar → Escolher → Experimentar →
Refletir → Evoluir). O Hoje tinha 8 blocos e uma "meta" com tarefa, pausa e leitura que parecia lista de obrigações.

## O que muda
- Título: "O que você quer fazer agora?"
- **"Como foi?"** no topo quando há experimento planejado (sem data, ou com data de hoje ou antes).
- **3 portas:** "Tenho uma situação pela frente" (experimento), "Quero um desafio" (escada), "Momento difícil" (Kit).
- **Uma sugestão só**: o passo da sua trilha, ou o próximo passo (com "Por que esta?", "Outra sugestão" e,
  em desafio, "Fazer como experimento"). "Parar por hoje" aparece depois de praticar.
- Saem do Hoje: faixa do personagem/nível, checklist "Meta de hoje", conversa com NPC, "O que treinar agora",
  "Seu caminho no app", convite de lembrete e "Ver mais". Nada apagado: continuam no app (Personagem, Trilhas, Praticar, Perfil).
- Ficam, discretos: "Uma qualidade sua" (com Meu foco), pergunta da quinzena, "Como você está agora?".

## Regras
- O Hoje não cobra: nada de contagem do dia nem "faltam N".
- Recomeço sem culpa continua igual.
- `dayPlan` continua no código (lembretes e notificações usam).

## Fora de escopo
- Escolher pilares (passo 4) e abas novas (passo 5).

## Pronto quando
- [x] e2e `app.spec.ts`: 3 portas, sugestão, sem RPG no Hoje; parar por hoje e mudar de ideia; Nina em Trilhas.
