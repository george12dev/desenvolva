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
