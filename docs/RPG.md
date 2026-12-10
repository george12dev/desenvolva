# Camada RPG

Design completo: documento "DESENVOLVA — Camada RPG (design)". Este arquivo resume as regras que o código segue.

## Regras que nunca mudam

- Todo avanço vem de fazer e registrar uma prática real. Nunca de dizer que sentiu menos ansiedade.
- Nada regride: não há perda de XP, item não quebra, avançar de classe mantém o que foi aprendido.
- Nada aleatório: sem loja, gacha ou loot sorteado. Todo item tem origem conhecida.
- Sem prazo, sem ranking, sem PvP. Monstros são padrões de pensamento, nunca pessoas.
- O Início continua com um único próximo passo. O RPG pode ser escondido em Perfil (RPG discreto).

## Classes e níveis (fase 1)

- Aprendiz (nível de classe 1 a 10) → 6 primeiras classes (até 50) → 2 segundas classes cada (até 70).
- Toda classe tem todos os estilos de prática e pode aprender a árvore inteira. A classe muda história, visual e caminho sugerido.
- Não existe troca de classe. A primeira classe pode ser reescolhida uma vez nos primeiros 7 dias.
- Nível de base (1 a 99): `12 · (n − 1)^1,75` de XP total. Nível de classe: `20 · (n − 1)^1,6` de XP desde que a classe começou.
- O XP de classe é derivado: `XP total − class_xp_base` (gravado na tabela `characters` quando a classe começa). Assim nenhuma rota de XP precisa saber da classe.
- Pontos de habilidade: 1 por nível de classe acima do 1 (Aprendiz dá 9).
- Catálogo e curvas: `packages/shared/src/rpg.ts`. Sprites em pixel art desenhados em código: `apps/web/src/components/pixel.tsx`.

## Árvore de habilidades (fase 2)

- 21 técnicas reais em 7 áreas (`packages/shared/src/rpg-skills.ts`). Toda classe vê a árvore inteira; a classe só ordena as áreas.
- Desbloquear custa 1 ponto. Aprofundar custa 1 ponto no nível 3 (pede 8 usos) e outro no nível 5 (pede 25 usos).
- O nível sobe pelo uso: contamos registros que já existem (missões, práticas de mindfulness, leituras estoicas, experimentos, inventário, diário) ligados à técnica.
- Cada nível libera uma variação mais profunda da mesma prática. Habilidades nunca mudam o XP.
- Tabela `skills_learned` guarda só a etapa comprada; o resto é calculado.

## Bestiário e cartas (fase 3)

- 9 monstros = padrões de pensamento (`packages/shared/src/rpg-monsters.ts`): Holofote, Leitor de Mentes, Vidente do Desastre, Ensaiador, Crítico Interno, Remoedor, Tudo-ou-Nada, Deveria, Comparador. Nunca pessoas.
- Vencer = registrar o pensamento (opcional), dar nome ao padrão e escrever outra visão ou uma ação feita mesmo assim. XP de reflexão, até 3 por dia (`DAILY_CAPS.thought`).
- A primeira vitória sobre cada monstro dá a Carta de Aprendizado com a sua resposta. Dá para escolher outra resposta para a carta.
- O bestiário mostra só "conhecido" e a carta. Sem gráfico de frequência.
- "Registrar pensamento" fica no Laboratório e no bestiário (ação secundária; o Início continua com um passo).

## Equipamento (fase 4)

- Espaços: cabeça, corpo, mão, pés e dois acessórios. 17 itens em `packages/shared/src/rpg-items.ts`.
- Origem sempre conhecida: conquistas, nível de base (10, 25, 50), terminar um livro, juntar cartas. Na fase 5 entram chefes e mentores.
- Item ganho é gravado em `user_items` e nunca sai, mesmo que a condição deixe de valer (ex.: apagar um registro).
- Itens não dão bônus de XP. Fazem três coisas: dica na hora da prática (contexto social, experimento, mindfulness, pensamento ou qualquer), atalho para uma prática e mudança no visual do personagem.
- Cartas de Aprendizado encaixam em itens com encaixes; a resposta aparece junto com a dica do item.
