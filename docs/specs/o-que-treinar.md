# O que treinar agora, por área

> Status: feita · Data: 2026-12-13 · PR: #

## Por quê
George: "o app ainda está confuso. Talvez seja ideal eu saber o que preciso treinar, saber como está meu progresso de acordo com as minhas categorias."

## O que muda
- **Hoje** ganha um cartão pequeno **"O que treinar agora"**, logo abaixo da Meta de hoje:
  - uma área (das que você escolheu em Áreas em destaque), o porquê em uma frase e **um botão** que abre uma tarefa dessa área;
  - "Ver minhas áreas" (recolhido) mostra cada área escolhida com uma barra e quantas vezes você já praticou.
- **Evolução**: o cartão "Áreas praticadas" vira "Suas áreas", com as escolhidas primeiro e em negrito.
- Usa a **lista única de 7 áreas** que George escolheu para o app inteiro (2026-12-13): Atenção, Atenção plena, Pensamentos e experimentos, Conversa e coragem, Autoestima e autocompaixão, Corpo e sono, Valores e estoicismo. Ela mora em `APP_AREAS` (packages/shared/src/area-progress.ts); outras telas devem reaproveitá-la.
- Enquanto o Perfil ainda tem as 10 opções de "Áreas em destaque", cada opção conta para uma das 7 (ex.: Coragem e Comunicação → Conversa e coragem; Confiança → Pensamentos e experimentos; Autonomia → Valores e estoicismo).
- Nenhuma tela nova. Sem áreas escolhidas, o cartão usa todas e lembra que dá para escolher no Perfil.

## Regras
- O número mostrado é o **total de práticas** de cada área: só cresce, nunca cai (mesmo princípio do XP).
- A sugestão olha as **últimas 2 semanas**: a área escolhida que menos apareceu nelas; empate vai para a de menor total.
- A tarefa sugerida respeita a dificuldade escolhida no Perfil e evita repetir uma feita nos últimos 2 dias. Mesma entrada, mesma saída (sem sorteio).
- Textos não cobram, não comparam com outras pessoas e não falam em atraso. Não é nota.
- Contagem por registro: tarefa feita (pela área da tarefa), pausa de atenção plena, experimento concluído e pensamento registrado (Pensamentos), diário e inventário (Autoestima), leitura estoica (Valores).
- Não aparece no recomeço (3+ dias sem registro), para o Hoje ficar curto.

## Fora de escopo
- Metas por área, níveis por área, gráficos novos.
- Mudar a Meta de hoje ou o motor de próximo passo.
- Modo jogo e mundo aberto (congelados).

## Pronto quando
- [x] Teste: a sugestão é a área escolhida menos praticada em 2 semanas.
- [x] Teste: total só soma (praticar mais nunca baixa o número).
- [x] Teste: tarefa sugerida não passa da dificuldade escolhida.
- [x] Hoje mostra o cartão com um botão; Evolução mostra as 7 áreas.
- [x] Teste: toda tarefa, todo estilo e toda opção de destaque caem em uma das 7.
