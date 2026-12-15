# Quanto você ficou se vigiando

> Status: feita · Data: 2026-12-15 · PR: #79

## Por quê
George: "como eu sei que eu estou superando esse meu problema de automonitoramento, efeito holofote ou do olhar? Hoje isso é possível no app?" A Evolução mostrava medo antes/depois dos experimentos e a pergunta da quinzena, mas nada media o **vigiar** em si.

## O que muda
- Ao **concluir um desafio de atenção** (tarefas do módulo A, como "Deixar o olhar passear"), a folha de concluir ganha uma pergunta opcional: **"Quanto você ficou se vigiando?"** de 0 (nada) a 10 (o tempo todo), com a dica "olhar, aparência, se alguém reparou".
- **Evolução** ganha o cartão **"Quanto você se vigiou"**: uma linha simples com as respostas (últimas 20) e uma frase comparando o começo com agora (média das 3 primeiras x das 3 últimas).

## Regras
- Opcional: dá para concluir sem responder. Não vale XP e não muda o XP (o app não premia "menos ansiedade").
- Sem meta, sem sequência, sem nota "boa". Subir de novo é normal e a frase diz isso.
- Não aparece no Hoje.

## Fora de escopo
- Perguntar em outras tarefas, nos experimentos ou na quinzena.

## Pronto quando
- [x] A pergunta aparece só em desafios de atenção e é opcional.
- [x] A resposta fica em `activity_completions.watch` (migração 0022) e volta no estado.
- [x] A Evolução mostra a linha e a frase; testes do código compartilhado e e2e passam.
