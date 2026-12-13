# O que treinar agora, por área

> Status: feita · Data: 2026-12-13 · PR: #

## Por quê
George: "o app ainda está confuso. Talvez seja ideal eu saber o que preciso treinar, saber como está meu progresso de acordo com as minhas categorias."

## O que muda
- **Hoje** ganha um cartão pequeno **"O que treinar agora"**, logo abaixo da Meta de hoje:
  - uma área (das que você escolheu em Áreas em destaque), o porquê em uma frase e **um botão** que abre uma tarefa dessa área;
  - "Ver minhas áreas" (recolhido) mostra cada área escolhida com uma barra e quantas vezes você já praticou.
- **Evolução**: o cartão "Áreas praticadas" passa a mostrar as **10 áreas** (as 6 de antes + Comunicação, Corpo e sono, Autocompaixão, Valores), com as escolhidas primeiro e em negrito.
- Nenhuma tela nova. Sem áreas escolhidas, o cartão usa todas e lembra que dá para escolher no Perfil.

## Regras
- O número mostrado é o **total de práticas** de cada área: só cresce, nunca cai (mesmo princípio do XP).
- A sugestão olha as **últimas 2 semanas**: a área escolhida que menos apareceu nelas; empate vai para a de menor total.
- A tarefa sugerida respeita a dificuldade escolhida no Perfil e evita repetir uma feita nos últimos 2 dias. Mesma entrada, mesma saída (sem sorteio).
- Textos não cobram, não comparam com outras pessoas e não falam em atraso. Não é nota.
- Contagem: área de habilidade = registros com XP que treinam aquela habilidade; área nova = tarefas feitas do módulo dela.
- Não aparece no recomeço (3+ dias sem registro), para o Hoje ficar curto.

## Fora de escopo
- Metas por área, níveis por área, gráficos novos.
- Mudar a Meta de hoje ou o motor de próximo passo.
- Modo jogo e mundo aberto (congelados).

## Pronto quando
- [x] Teste: a sugestão é a área escolhida menos praticada em 2 semanas.
- [x] Teste: total só soma (praticar mais nunca baixa o número).
- [x] Teste: tarefa sugerida não passa da dificuldade escolhida.
- [x] Hoje mostra o cartão com um botão; Evolução mostra as 10 áreas.
