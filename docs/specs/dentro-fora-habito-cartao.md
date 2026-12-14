# Atenção dentro e fora, teste de hábito e cartões de bolso

> Status: feita · Data: 2026-12-14 · PR: #

## Por quê
George gostou de três ideias de um livro de TCC e do curso dele: um experimento curto de atenção (efeito holofote e automonitoramento), testar os hábitos de proteção e um cartão de bolso. E pediu: "revise como o app está hoje pra que a gente consiga ter uma boa experiência na usabilidade".

## O que revisei antes
- **Hoje** já tem a Meta de hoje (4 itens) e o cartão do Kit. Nada novo entra ali.
- **Laboratório**: o único caminho para testar uma previsão era o assistente de **10 etapas**, pesado para um teste rápido. Os hábitos de proteção já existiam (etapa 4), mas escondidos no meio.
- **Kit**: já é longo (Remoendo, atalhos, 11 situações, 5 momentos). As "runas" ficavam no fim, com nome de jogo, e só mostravam a resposta, sem o pensamento.
- **Trilha "Sair do modo vigia"**: tinha dois passos parecidos (Três detalhes do lugar e Ouvir o lugar) e pedia um experimento genérico.

## O que muda
1. **Atenção dentro e fora** (tarefa nova `a17`, área Atenção): uns 3 minutos com a atenção em você, uns 3 com a atenção no lugar e nas pessoas, e no fim comparar como se sentiu e o que notou em cada parte. Entra na trilha "Sair do modo vigia" no lugar de "Três detalhes do lugar", que repetia "Ouvir o lugar".
2. **Testar um hábito de proteção** (Laboratório): versão curta do experimento, em **4 passos**: onde, qual hábito, o que você prevê que acontece sem ele, e depois "aconteceu?" com o que você leva disso. O cartão "Novo experimento" vira um só cartão com dois botões: o teste curto (principal) e o experimento completo. Também abre pela técnica "Largar o Escudo" do Kit ("Praticar agora"). Na trilha, os passos de experimento passam a sugerir esse teste.
2b. **Data opcional** (pedido de George: "na meta do dia está me sugerindo um experimento que ainda vou fazer"): ao planejar um teste ou experimento, "Quando você vai fazer? (opcional)" com Sem data / Amanhã / escolher dia. Sem data, nada muda. Com data, a Meta de hoje só sugere registrar o resultado a partir daquele dia, e o Laboratório mostra "Para 15/12". Campo `planDay` (coluna `plan_day`, migração 0018).
3. **Seus cartões** (Kit): substitui "Suas runas". Uma linha recolhida, logo abaixo dos atalhos, com cartões de dois lados: na frente o pensamento ansioso, no verso a resposta. Toque vira o cartão. Os cartões vêm sozinhos do que você já fez: teste concluído com aprendizado (previsão → o que aprendeu, marcado "testado") e pensamento registrado com resposta. Até 12, os testados primeiro.

## Regras
- Nenhuma tela ou área nova: só o que já existe (trilha, área Atenção, Laboratório, Kit).
- Teste de hábito é um experimento comum: mesmo XP de hoje (experimento, aprendizado, largar comportamento de segurança). Sem régua de desconforto e sem XP por nota.
- Cartões não dão nem tiram XP.
- Sem contato visual forçado; texto original, sem nomes de métodos de terceiros.

## Fora de escopo
- Escrever ou editar um cartão à mão, fixar ou esconder cartões.
- Cronômetro dentro da tarefa.
- Mudar a data de um experimento já planejado (dá para apagar e planejar de novo).

## Pronto quando
- [x] Teste: `a17` existe, área Atenção, sem contato visual forçado, e está na trilha.
- [x] Teste: um teste de hábito é reconhecido como tal e vira cartão "testado"; pensamento com resposta vira cartão; testados primeiro, no máximo 12.
- [x] Laboratório: o teste curto planeja e conclui um experimento em 4 passos.
- [x] Teste: experimento com dia marcado não aparece no próximo passo antes do dia e aparece no dia; a API guarda e valida o dia.
- [x] Kit: "Seus cartões" aparece recolhido e o cartão vira ao tocar.
