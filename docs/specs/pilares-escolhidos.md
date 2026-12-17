# Pilares escolhidos, desafios de confiança realista e provas

> Status: decidida · Data: 2026-12-17 · PR: (passo 4 de [tres-pilares.md](tres-pilares.md))

## Por quê
"Meu foco" era um liga/desliga com uma lista fixa. Com os três pilares, a pessoa escolhe o que quer desenvolver
e o app sugere a partir disso. George também pediu (adendo de 17/12) confiança realista: agir sem depender de
aprovação nem de se sentir confiante o tempo todo. "O objetivo não é fazer o usuário se sentir incrível o tempo
todo, mas ajudá-lo a não depender de uma sensação constante de confiança para viver com liberdade."

## O que muda
- **"O que você quer desenvolver?"** nas boas-vindas e no Perfil (no lugar do interruptor "Meu foco"):
  os 3 pilares, marque 1, 2 ou 3. "Áreas em destaque" continuam como estão (os temas).
- As sugestões do Hoje (tarefa e ideia do dia) vêm dos pilares escolhidos mais o apoio
  (atenção plena, experimentos, estoicismo). Em Trilhas, "Olhar livre em 4 semanas" continua primeiro (decisão de 17/12) e depois vêm as dos pilares escolhidos.
- "Uma qualidade sua" aparece no Hoje quando o pilar 3 (Relação consigo mesmo) está escolhido.
- A frase **"Você não precisa se sentir confiante para agir."** aparece nas boas-vindas, na escolha de pilares
  e no fim do experimento.
- **4 desafios novos** (módulo D, pilar 3, aparecem na escada e em Desafios):
  d14 Decidir sem pedir confirmação · d15 Responder sem explicar demais ·
  d16 Deixar um detalhe imperfeito à vista · d17 Agir inseguro, sem compensar.
- **Provas do que você fez** no Inventário de Valor (Praticar › Autoestima): o app junta sozinho os experimentos
  concluídos e os desafios feitos, do mais recente. Não pede nada e não vale XP.

## Regras
- Nada é apagado. Coluna nova e opcional `profiles.pillars` (migração 0024). Vazia = ainda não escolheu.
- Quem ainda não escolheu fica com os pilares 2 e 3 (o mesmo que "Meu foco" ligado). Quem tinha desligado
  "Meu foco" neste aparelho fica com os três.
- Sempre pelo menos 1 pilar. Praticar mostra tudo, sempre: o pilar só decide o que é sugerido.
- O desafio escolhido na escada vale no Hoje mesmo fora dos pilares.
- Provas só leem o que a pessoa fez. Nada de dado fictício, nada de nota sobre ansiedade.
- XP não muda neste passo.

## Fora de escopo
- Abas novas (passo 5), esconder outros ajustes (passo 6), tabela de XP (passo 7).
- Provas no PDF do diário.

## Pronto quando
- [x] Teste em `packages/shared/test/pillars.test.ts`: o conteúdo por pilar e os 4 desafios novos.
- [x] Perfil mostra os 3 pilares; trocar muda a sugestão do Hoje (e2e).
- [x] Inventário mostra "Provas do que você fez" depois de um desafio feito (e2e).
