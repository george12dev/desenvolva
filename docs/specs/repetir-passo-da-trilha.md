# Repetir um passo da trilha

> Status: feita · Data: 2026-12-17 · PR: #87

## Por quê
George: "Eu gostaria de poder repetir algum passo, mesmo após concluí-lo."

Hoje um passo feito vira só um ✓. Para fazer de novo, é preciso achar a mesma lição, tarefa ou pausa em outra tela.

## O que muda
- Em **Trilhas**, na lista "Ver todos os passos", cada passo feito ganha o botão **Repetir**. Ele abre a mesma coisa que o passo abriu da primeira vez (a lição, a tarefa, a pausa, o registro, o teste de hábito ou o chefe).
- Trilha concluída ganha **Ver os passos**, com o mesmo botão **Repetir** em cada passo.
- Uma frase curta embaixo da lista: "Repetir não muda o seu progresso na trilha."

## Regras
- A trilha **nunca anda para trás**: repetir só cria um registro novo; os passos feitos continuam feitos.
- O XP é o de sempre de cada prática, sem XP extra pela trilha:
  - tarefa repetida no mesmo dia não dá XP de novo ("Feita hoje", [spec](tarefa-uma-vez-por-dia.md)); em outro dia dá;
  - lição relida não dá XP de novo (leitura conta uma vez só);
  - pensamento, diário e inventário seguem os limites por dia que já existem.
- Se o passo repetido for igual ao passo atual (ex.: outro teste de hábito), ele pode contar para o passo atual. Isso só faz a trilha andar para frente.

## Fora de escopo
- Mudar o XP das pausas de atenção plena (cada pausa já dá XP pelo tempo praticado).
- Repetir passos de missões de mentor ou do modo jogo (congelados).

## Pronto quando
- [x] Teste: repetir um passo já feito não faz a trilha voltar e não apaga a data do passo.
- [x] Teste (e2e): passo feito mostra "Repetir" e abre a mesma lição.
