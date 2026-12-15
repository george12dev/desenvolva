# Escada de desafios

> Status: feita · Data: 2026-12-15 · PR: #79

## Por quê
George leu "Escolha um desafio leve na aba Desafios" e não achou a aba. Depois: "acho que essas informações estão muito escondidas" e "pode ter algo como se fosse uma escada de desafios, ou algo para eu escolher qual desafio eu quero fazer hoje".

## O que muda
- **Hoje:** embaixo da tarefa do dia aparece o link **"Prefiro um desafio"**. Nenhum item novo na lista.
- O link abre **"Sua escada de desafios"**: 3 degraus (Leve, Moderada, Intensa, os nomes de dificuldade que o app já usa). Mostra em qual degrau você está e **3 desafios** dele para escolher.
- O desafio escolhido **vira a tarefa de hoje** (o item 1 do Seu dia). "Outra sugestão de tarefa" desfaz a escolha.
- **Subir:** com 3 desafios diferentes feitos num degrau, a escada mostra "Subir para o próximo degrau". Subir é um toque seu; dá para voltar a um degrau de baixo quando quiser.
- **Praticar:** a escada sai da parte recolhida e fica no topo de Tarefas. A lista completa com filtros continua recolhida embaixo ("Todos os desafios, com filtro").
- **Desafio novo no degrau Leve: "Deixar o olhar passear"** (a18), vindo de uma orientação que George recebeu: andar e deixar o olhar ir para coisas e pessoas por 1 ou 2 segundos, sem regra e sem vigiar; se vier "fui descoberto", não brigar e seguir. Frase-guia: "não existe jeito certo de olhar, o objetivo é parar de vigiar". Sem contato visual forçado.
- Textos da lição "A confiança vem depois" e de outras que apontavam para nomes antigos ("aba Desafios", "Treinar", "Início") passam a usar os nomes reais.

## Regras
- Usa só os desafios que já existem (atividades com `challenge` ou do módulo A). Nenhuma lista nova de categorias.
- Sem sequência de dias, sem prazo e sem cobrança. Nada tira XP; o XP é o de sempre da tarefa.
- Subir nunca é automático (sem exposição forçada). Degrau acima só abre com 3 desafios feitos no de baixo.
- A escolha do dia fica no servidor (`profiles.reroll.pick`, vale só naquele dia). O degrau escolhido fica no aparelho (localStorage), como a ordem do Kit.

## Fora de escopo
- Outros desafios novos além do "Deixar o olhar passear".
- Mudar o mapa, regiões ou chefes (modo jogo congelado).

## Pronto quando
- [x] Hoje mostra "Prefiro um desafio"; escolher um desafio troca a tarefa do dia.
- [x] O degrau de cima só abre depois de 3 desafios feitos no de baixo.
- [x] Praticar mostra a escada no topo.
- [x] Testes do código compartilhado e e2e passam; prints no PR.
