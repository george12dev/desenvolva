# Camada RPG

Design completo: documento "DESENVOLVA — Camada RPG (design)". Este arquivo resume as regras que o código segue.

## RPG enxuto (2026-12-12)

O RPG foi enxugado para ficar só com o que leva a uma prática real e uma camada leve de identidade.
Análise e motivos: documento "RPG do Desenvolva: o que manter e o que retirar". Nada foi apagado do banco:
tabelas, rotas e itens ganhos continuam; só deixaram de aparecer.

- **Fica:** Nível (único número), Kit de bolso, monstrinhos e Bestiário com as cartas, chefes, NPCs e Diário de missões, Mapa, primeira classe, aparência, sprites (congelados), RPG discreto.
- **Escondido:** atributos ("Áreas praticadas") e conquistas só na Evolução; modo jogo só liga no Perfil (o Mapa mostra apenas "Voltar ao mapa simples" quando está ligado).
- **Saiu da tela:** Mochila (lembranças), tela de equipar com espaços, dicas de item e encaixe de cartas (o Álbum de Cartas segue sendo ganho, como visual), segunda classe e nível de classe, títulos (níveis com nome) e regiões com cadeado com o RPG visível.
- **Visual automático:** cada item ganho veste sozinho o boneco; em cada espaço vale o item mais novo (`autoGear` em `apps/web/src/components/equipment.tsx`). A ficha lista as peças ganhas e de onde vieram.
- **Classe:** escolhida uma vez, ao sair de Aprendiz, no Nível `CLASS_OPENS_AT` (mesmo XP do nível 10 de Aprendiz). `charInfo().canAdvance` só vale para Aprendiz; a API recusa segunda classe (409). Quem já tinha segunda classe continua com ela.
- **Títulos:** só existem no RPG discreto, onde são o único nível. Com o RPG visível, a tela de título novo não abre.
- As seções abaixo descrevem o desenho original; onde elas falam de equipar, Mochila, segunda classe ou dicas de item, vale o que está aqui.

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
- Catálogo e curvas: `packages/shared/src/rpg.ts`. Sprites em pixel art desenhados em código, animados em 8 direções: `apps/web/src/lib/sprite/` e `apps/web/src/components/pixel.tsx` (detalhes em `docs/ARTE.md`).

## Árvore de habilidades (fase 2)

- 21 técnicas reais em 7 áreas (`packages/shared/src/rpg-skills.ts`). Toda classe vê a árvore inteira; a classe só ordena as áreas.
- Desbloquear custa 1 ponto. Aprofundar custa 1 ponto no nível 3 (pede 8 usos) e outro no nível 5 (pede 25 usos).
- O nível sobe pelo uso: contamos registros que já existem (missões, práticas de mindfulness, leituras estoicas, experimentos, inventário, diário) ligados à técnica.
- Cada nível libera uma variação mais profunda da mesma prática. Habilidades nunca mudam o XP.
- Tabela `skills_learned` guarda só a etapa comprada; o resto é calculado.
- Na rotina: cada habilidade tem "Use quando" e um exemplo genérico (`when`, `example`). A Meta de hoje mostra, na missão e na pausa, qual habilidade aquele item treina e quando usá-la fora do app (`skillOfStep`); a folha da missão repete com o exemplo. Habilidade bloqueada já pode ser usada e o uso já conta; desbloquear só abre variações. Só informa: nada dá ou tira XP. Some com o RPG discreto.

## Bestiário e cartas (fase 3)

- 9 monstros = padrões de pensamento (`packages/shared/src/rpg-monsters.ts`): Holofote, Leitor de Mentes, Vidente do Desastre, Ensaiador, Crítico Interno, Remoedor, Tudo-ou-Nada, Deveria, Comparador. Nunca pessoas.
- Vencer = registrar o pensamento (opcional), dar nome ao padrão e escrever outra visão ou uma ação feita mesmo assim. XP de reflexão, até 3 por dia (`DAILY_CAPS.thought`).
- A primeira vitória sobre cada monstro dá a Carta de Aprendizado com a sua resposta. Dá para escolher outra resposta para a carta.
- O bestiário mostra só "conhecido" e a carta. Sem gráfico de frequência.
- "Registrar pensamento" fica no Laboratório e no bestiário (ação secundária; o Início continua com um passo).

## Equipamento (fase 4)

- Espaços: cabeça, corpo, mão, pés e dois acessórios. 17 itens em `packages/shared/src/rpg-items.ts`.
- Origem sempre conhecida: conquistas, nível de base (10, 25, 50), terminar um livro, juntar cartas. Chefes e mentores entregam mais 12 itens (fase 5).
- Item ganho é gravado em `user_items` e nunca sai, mesmo que a condição deixe de valer (ex.: apagar um registro).
- Itens não dão bônus de XP. Fazem três coisas: dica na hora da prática (contexto social, experimento, mindfulness, pensamento ou qualquer), atalho para uma prática e mudança no visual do personagem.
- Cartas de Aprendizado encaixam em itens com encaixes; a resposta aparece junto com a dica do item.

## Chefes e mentores (fase 5)

- Chefe = uma situação real que a pessoa escolhe (nunca imposta), numa região, com uma escada de 3 a 5 degraus editáveis. Há sugestões em `BOSS_TEMPLATES` (`packages/shared/src/rpg-world.ts`).
- A "vida" do chefe são os degraus que faltam. Nunca medimos ansiedade, e ir com ansiedade conta igual.
- Enfrentar um degrau (`POST /v1/rpg/bosses/:id/steps/:i`) grava um experimento concluído no Laboratório, com o XP normal de experimento. Dá para repetir um degrau quando quiser. Vencer todos marca o chefe como vencido e entrega o item da região.
- Deixar um chefe de lado (`DELETE`) não tira itens, experimentos nem XP.
- A segunda classe pede nível 40 de classe **e** um chefe vencido (`charInfo().needsBoss`).
- Mentores: 6 (Lia, Tomé, Rui, Sêneca, Epicteto, Marco Aurélio), um por região. Cada um tem três missões em sequência, sem prazo, contadas a partir do aceite (leituras contam sempre). O fim entrega um item. Missões cumpridas ficam marcadas para sempre (`quest_progress.done_at`).
- Falas dos estoicos são resumos originais, nunca trechos de livros.

## Janelas e Mochila (fase 6)

- Barra fixa de janelas (Mochila, Equipar, Habilidades, Bestiário, Missões, Mapa) em todas as páginas, logo acima da navegação no celular e embaixo, no centro, no computador (`apps/web/src/components/windows.tsx`). Cada botão abre UMA janela por cima da página (não bloqueia a página); fechar com o X, Esc ou o mesmo botão. `?win=` guarda a janela aberta (`/jornada/?tab=missoes` antigo vira `?win=missoes`). No computador, Alt (ou Option) + E, Q, S, B, U, M abre e fecha, em qualquer página. Na primeira vez aparece uma dica sobre a barra. Com o RPG discreto, a barra some.
- A Jornada mostra a ficha (personagem, atributos, atalhos e runas) e uma grade com as mesmas janelas e o que cada uma tem.
- Mochila (`packages/shared/src/rpg-bag.ts`, `apps/web/src/components/bag.tsx`), em quatro abas:
  - Usáveis: um pergaminho por habilidade desbloqueada. Abre a prática e nunca acaba.
  - Equip: itens ganhos (E = equipado).
  - Cartas: as Cartas de Aprendizado.
  - Diversos: lembranças que caem sempre de um registro real (Folha Serena = mindfulness, Pegada de Viajante = missão, Fragmento de Coragem = experimento concluído, Pedra do Degrau = degrau de chefe, Gota de Tinta = diário, Semente de Valor = Inventário de Valor, Página Virada = leitura) e uma lembrança por monstro vencido (`Monster.drop`). Quantidade = número de registros; tocar mostra de onde veio.
- Tudo é calculado do que já existe: sem tabela nova, sem sorteio, sem gasto, sem bônus de XP.

## Campo de Treino, mestres de classe e mais monstros (fase 7)

- Campo de Treino: a Instrutora Nina (`kind: "treino"`) aparece para todos, com três tarefas básicas (uma missão, um mindfulness, um pensamento registrado). Entrega a Fita de Aprendiz.
- Mestres de classe (`kind: "classe"`): Iara (Andarilho), Bento (Erudito), Yara (Sentinela), Otto (Alquimista), Cora (Menestrel), Davi (Guardião). Cada um aparece só para quem é da classe ou de uma segunda classe dela (`mentorsFor`), com três missões ligadas ao estilo da classe e um item próprio. A API recusa (403) aceitar o mestre de outra classe. Itens de mestres de outras classes não aparecem na lista.
- 5 monstros novos: Rotulador, Peneira, Apagador, Termômetro, Carregador de Culpa (14 no total), cada um com carta e lembrança.
- Álbum de Cartas: acessório ganho ao juntar 10 cartas.

## Próximo passo do Início (`packages/shared/src/next-step.ts`)

Motor de regras determinístico, sem IA e sem sorteio. `rankNextSteps` devolve até 6 opções ordenadas, cada uma com uma frase do porquê; o Início mostra só uma, e "Outra sugestão" (o mesmo contador diário de `/me/reroll`) passa para a seguinte.

1. Primeiro o que está em andamento: experimento planejado sem resultado, missão começada, próximo degrau do chefe mais antigo (chefes ficam de fora com o RPG discreto).
2. Depois práticas diárias e de mindfulness, pontuadas por: estilo menos praticado nos últimos 30 dias, prática não feita há 14+ dias, prática nova, prioridades, favoritas e missão de mentor em andamento. O que foi feito nas últimas 48 h perde pontos, e a lista evita repetir estilo.
3. Dificuldade: nunca acima da escolhida no perfil; um degrau mais leve depois de 7+ dias sem registrar nada ou de um experimento marcado como difícil na última semana.

Não lê crença nem ansiedade, não mexe em XP e os textos não cobram (há teste para isso). Ponto de extensão: `extraScore`, uma pontuação opcional somada a cada candidato.

Prioridades ("áreas em destaque"): quantas quiser, de nenhuma a todas. Só dão um empurrão; com todas marcadas, deixam de pesar.

## Meta de hoje (`packages/shared/src/day-plan.ts`)

O Início mostra a meta de hoje, um checklist curto e numerado (com barra de progresso): a missão (o próximo passo acima), uma pausa de atenção plena e a ideia do dia. A lista é calculada sobre o histórico de antes de hoje, então não muda enquanto você marca; cada item se marca sozinho pelo que foi registrado hoje. Um item feito já conta. Depois da missão, duas saídas que valem o mesmo: "Mais uma missão" (mostra a próxima sugestão) ou "Parar por hoje" (fecha o dia; guardado só no aparelho, até o dia virar). Nada disso dá ou tira XP.


## Seu caminho no app (`packages/shared/src/path.ts`)

Abaixo da meta de hoje, a ordem sugerida para conhecer o app, um passo por vez: missão, atenção plena, leitura, autoestima, Bestiário, habilidade, mentor, experimento, equipar, livro e, por último, chefe. Mostra só o próximo, com "Ver a ordem completa". Cada passo se marca sozinho pelo histórico; nada fica bloqueado e dá para fazer fora de ordem. Com o RPG discreto, os passos do RPG saem. Some quando tudo já foi visto.

## Guia pelos NPCs (`packages/shared/src/guide.ts`)

A jornada é conduzida como conversa com NPCs, um passo de cada vez. O guia principal é a Instrutora Nina enquanto Aprendiz e o mestre da classe depois; outros mentores apresentam partes do app.

- Missão de NPC em quatro etapas, como num diário de missões: falar (marcador **!**), aceitar, fazer as tarefas e voltar para receber (marcador **?**). O item já é ganho quando a tarefa termina (regra de sempre); voltar é ouvir a despedida e ver o que ganhou.
- Ordem: voltar para receber vem primeiro; depois Nina, Habilidades (se houver pontos), Equipar (se houver item), Biblioteca (Epicteto), mentor da região da classe, autoestima (Sêneca), Laboratório (Rui), escolher a classe (quando dá), mestre da classe e chefes (Marco Aurélio).
- A tarefa em andamento do guia principal segura o tutorial; as de outros mentores vão para o fim. Só um **!** por vez.
- Apresentações somem quando a parte já foi usada ou com "Já sei usar". "Agora não" adia até amanhã. Nada fica bloqueado e nada dá ou tira XP.
- `shownWindows`: a barra mostra só as janelas que um NPC já apresentou ou que você já usou (Missões e Mapa sempre). Atalhos de teclado e a Jornada abrem todas, e "Todas as janelas" mostra todas na barra.
- A memória do guia (visto, recebido, adiado, todas as janelas) fica no aparelho (`localStorage`). Com o RPG discreto, o guia some e volta "Seu caminho no app".

## Modo jogo: mundo aberto (opcional)

- Liga em Perfil (Modo jogo) ou no próprio Mapa ("Modo jogo: andar pelo mundo aberto"). Começa desligado, fica só no aparelho (`localStorage`, `apps/web/src/lib/game-mode.ts`) e some com o RPG discreto.
- O Mapa troca a cena pequena por um mundo contínuo de 60x60 ladrilhos: Campo de Treino no centro, as 6 regiões em volta e dois lagos nos cantos de baixo (`packages/shared/src/open-world.ts`, determinístico e testado). Câmera segue o personagem, só a parte visível é desenhada, minimapa no canto.
- Tocar no chão anda até lá (A*, sem cortar quina); tocar num NPC, monstrinho conhecido ou chefe ativo leva até ele e abre a mesma ficha de sempre. Setas/WASD andam e Enter fala com quem está perto. Com "reduzir movimento", chega na hora.
- Os botões "Ir até ..." embaixo do mundo levam aos NPCs com "!" ou "?": o caminho curto continua. Andar não dá nem tira XP.
