# Sem livros e sem o botão Ler

> Status: feita · Data: 2026-12-14 · PR: #77

## Por quê
George não achou a parte de livros interessante e só ele usa o app hoje: "acho que é interessante remover tudo".

## O que muda
- Some o botão **Ler** da faixa de Praticar e a tela Biblioteca (`/biblioteca/`).
- Somem os livros: "Seus livros", adicionar livro, registro de páginas, anotações de leitura e os 5 livros do catálogo.
- Some a aba **Livros** do admin, as rotas `/v1/books*` e os livros da importação da v1.
- Some o que só existia por causa dos livros: conquista "Leitor", item "Marcador de Página", lembrança "Página Virada", passo "Começar um livro" do caminho e a apresentação da Biblioteca (Epicteto).
- Lições curtas e textos estoicos **continuam**: na ideia do dia, nas trilhas, no Kit, na folha de cada habilidade e no Templo da Sabedoria (que agora lista os textos estoicos direto). Tarefas de missão do tipo "Leia..." abrem o texto direto.
- Migração `0020_sem_livros` apaga as tabelas `user_books`, `reading_logs`, `reading_notes`, a coluna `profiles.books_seeded`, o conteúdo `book` de `content_items`, a conquista `read3` e o item `marcador` (ganho e equipado).

## Regras
- O XP já ganho com livros fica no histórico: o nível e as áreas não mudam (XP só soma).
- Ler lições e textos estoicos continua dando XP do tipo "Leitura".

## Fora de escopo
- Remover lições ou estoicismo (George escolheu manter).

## Pronto quando
- [x] Nenhum link leva a `/biblioteca/` e Praticar mostra 4 partes.
- [x] Nada de livros na API, no app e no admin; testes passam.
- [x] Migração apaga as tabelas e mantém `xp_transactions`.
