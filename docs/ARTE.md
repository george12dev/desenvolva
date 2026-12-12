# Arte do jogo (sprites 2.5D)

Referência de estilo: RPGs 2.5D clássicos, como Ragnarok Online, em que personagens e monstros são
**sprites 2D em pixel art, animados quadro a quadro**, por cima de cenários com aparência 3D.
Toda a arte daqui é **original e desenhada em código**: nenhum sprite, nome ou arquivo de outro jogo é usado.

Galeria viva com todas as classes e monstros, em 8 direções e todas as ações: **`/arte/`** (só para administradores).

## Como funciona

- `apps/web/src/lib/sprite/raster.ts`: rasterizador sem DOM. Formas (elipse, cápsula, polígono) viram pixels numa
  grade pequena. Cada pixel recebe um tom de uma rampa de 4 cores pela **normal da superfície** contra uma luz do alto
  à esquerda (é o que dá o aspecto "pré-renderizado 3D" desses sprites). Rampas com desvio de matiz (sombra puxa para
  roxo, luz para amarelo). **Contorno colorido** (a cor escura da peça vizinha, não preto puro) e linhas internas onde uma
  peça passa por cima de outra. Sombra no chão semitransparente.
- `apps/web/src/lib/sprite/rig.ts`: esqueleto dos sprites.
  - **Personagem chibi** (~2,5 a 2,8 cabeças), com **três corpos** que a pessoa escolhe em Personagem › Aparência
    (junto com 4 tons de pele; fica no aparelho, `lib/appearance.ts`):
    - masculino: ombros largos, pescoço, cabeça um pouco menor, cabelo curto espetado, olhos menores com sobrancelha;
    - neutro (padrão): no meio, cabelo médio até a orelha;
    - feminino: cintura marcada, cabelo comprido, olhos grandes com cílios.
    Cabelo, rosto e chapéu são calculados pela normal da esfera (o mesmo código desenha frente, 3/4, perfil e costas).
  - **Kit por classe** (`KIT` em `rig.ts`), para cada classe ter silhueta própria: Aprendiz espada curta e bolsa,
    Andarilho cajado de caminhada, mochila e cachecol, Erudito casaco longo, livro e cajado com cristal, Sentinela capuz,
    arco e aljava, Alquimista avental, frasco e óculos, Menestrel alaúde nas costas e florete, Guardião elmo com pluma,
    ombreiras, escudo e espada. As segundas classes herdam o kit da primeira; capa na segunda classe.
  - **Mentores**: corpo que combina com o nome e barba nos mestres mais velhos (Sêneca, Epicteto, Marco, Bento, Otto).
  - **Monstros** = padrões de pensamento: espíritos que flutuam (corpo-cabeça redondo, cauda de fumaça, bracinhos) com a
    marca de cada padrão (holofote, antenas, bola de cristal, roteiro, chifres, concha, metade escura, dedo em riste,
    espelho, etiqueta, peneira, borracha, termômetro, saco). Chefes usam o mesmo corpo, maior, com chifres dourados.
  - **8 direções** (s, se, e, ne, n, nw, w, sw): 5 desenhadas e 3 espelhadas, como nos jogos clássicos.
  - **Ações**: parado (respira e pisca), andando, atacando (preparo, golpe, acompanhamento, volta), ferido (clarão),
    sentado; monstros também "sumindo" (o padrão se desfaz em brilhos, nunca morte).
- `apps/web/src/components/sprite.tsx`: `<canvas>` pequeno ampliado com `image-rendering: pixelated`, quadros
  guardados em cache e trocados por tempo. Com "reduzir movimento", fica parado no primeiro quadro.
- `apps/web/src/components/pixel.tsx`: `CharSprite`, `MonSprite`, `BossSprite`, `MentorSprite` (e os ícones de itens,
  que continuam em SVG 16x16). Em tamanhos pequenos, mostra só o busto.

## Cenários 2.5D

- `apps/web/src/lib/sprite/iso.ts`: chão isométrico 2:1 (ladrilhos de 32x16: grama, terra batida, calçamento, água),
  bordas do terreno com espessura (efeito de diorama) e objetos com volume e sombra (árvore, pinheiro, arbusto, boneco de
  treino, cerca, placa, poste, caixote, pedras, flores). Temas de cor por região.
- `apps/web/src/components/iso-scene.tsx`: palco num `<canvas>`, com ordenação por profundidade (x + y da grade), sprites
  andando em 8 direções conforme o movimento, e toque num mentor ou monstro para abrir a ficha. Para leitores de tela, a
  cena tem descrição e os mesmos atalhos viram botões abaixo dela.
- `apps/web/src/components/scenes.tsx`: **Campo de Treino** (janela Missões: o seu personagem treina num boneco, a
  Instrutora Nina e o mestre da classe ficam por perto) e a **região da sua classe** (janela Mapa: o mentor da região e os
  monstros que você já encontrou flutuando por ali).
- Nada de controle, pontuação ou perda: o personagem passeia sozinho. Com "reduzir movimento", a cena fica parada.

## Fontes consultadas (técnica, não arte)

- Estrutura de animação dos sprites de Ragnarok (ações, quadros, camadas, âncoras e tempo por quadro), só como estudo:
  [Ragnarok Research Lab: ACT](https://ragnarokresearchlab.github.io/file-formats/act),
  [Animation Systems](https://ragnarokresearchlab.github.io/rendering/animation-systems),
  [RagnarokFileFormats](https://github.com/rdw-archive/RagnarokFileFormats/blob/master/README.MD),
  [rAthena wiki: Acts](https://github-wiki-see.page/m/Jeybla/rathena/wiki/Acts).
- Contorno e sombreado em pixel art: [Lospec: pixel art outlines](https://lospec.com/articles/pixel-art-outlines),
  [Lospec: outlines usando cor](https://lospec.com/articles/pixel-art-outlines-part-2-using-color),
  [selective outlines](https://itch.io/t/2422252/pixel-tutorial-selective-outlines),
  [Pixnote: shading & lighting](https://pixnote.net/en/learn/shading).
- Isométrico 2:1 (cenários): [Pixel Parmesan: fundamentals of isometric pixel art](https://pixelparmesan.com/fundamentals-of-isometric-pixel-art/),
  [SLYNYRD Pixelblog 41: isometric](https://www.slynyrd.com/blog/2022/11/28/pixelblog-41-isometric-pixel-art).
- Pixels nítidos no navegador e folhas de sprite: [MDN: crisp pixel art](https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look),
  [Josh Comeau: sprites](https://www.joshwcomeau.com/animation/sprites/).
