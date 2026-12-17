# Visual "Noite calma"

> Status: feita · Data: 2026-12-17 · PR: #

## Por quê
George sentiu o layout "meio estranho" e "muito genérico". Motivos: tudo era uma caixa igual (com caixas dentro de caixas), fontes padrão (Inter + Sora), quatro cores de destaque disputando atenção e fundo azul-marinho com brilhos. Das 3 direções mostradas (prints em `visual-screens/`), George escolheu a B, "Noite calma".

## O que muda
- Fundo escuro neutro e liso (`#12171B`), sem brilhos coloridos.
- Títulos em Literata (letra de livro, combina com o estoicismo); texto em Atkinson Hyperlegible Next (feita para leitura fácil).
- Um destaque só: dourado `#F0C46C` para o botão principal, a aba atual e o progresso. Links viram texto sublinhado, não azul.
- Menos caixas: cartões sem sombra nem degradê; cartão dentro de cartão vira uma linha divisória; a tarefa atual ganha só uma faixa dourada à esquerda.
- Abas de Praticar viram pílulas simples; a frase do dia fica em itálico.
- Nome no topo escrito "Desenvolva", sem letras espaçadas.

## Regras
- Só estilo: nenhum texto, ordem ou funcionalidade muda.
- Contraste AA em tudo (axe limpo); foco visível em dourado.
- Cores de dados (roxo, verde, azul) continuam só em gráficos e marcadores de área.

## Fora de escopo
- Arte em pixel, mapa e mundo aberto (congelados).
- Tema claro.

## Pronto quando
- [x] Hoje, Trilhas, Praticar, Personagem, Evolução e Kit usam o novo tema.
- [x] `pnpm lint`, `pnpm typecheck`, `pnpm test` e os testes de acessibilidade passam.
