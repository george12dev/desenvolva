# Trilhas guiadas

> Status: feita (motor + 6 trilhas) · Data: 2026-12-14 · PR: #69

## Por quê
George: "seria interessante ter trilhas dentro do app. Trilha coragem, trilha ansiedade social, trilha autoconfiança… quero que você entenda a ideia para que eu possa seguir com elas em paralelo."

Hoje não existe um caminho com começo, meio e fim para um objetivo real. As missões dos mentores são 3 tarefas soltas e o app já parece ter caminhos demais. A trilha **substitui** as missões em cadeia dos mentores, em vez de virar mais um caminho.

## O que muda
- **Trilha** = um caminho guiado para um objetivo real, com uns 10 passos em **3 etapas**: *Entender → Treinar em casa → Na vida real*. O último passo é um **chefe**: uma situação real que a pessoa escolhe e divide em degraus.
- O nome é o que a pessoa quer **fazer**, não o problema: "Puxar conversa", e não "Ansiedade social".
- Cada passo usa uma peça que já existe: ler uma lição, registrar um pensamento, uma pausa de atenção plena, uma tarefa, planejar ou concluir um experimento, vencer um chefe. Nada de sistema novo.
- **Mapa** ganha, no topo, o cartão **Trilhas**:
  - sem trilha ativa: a lista de trilhas (nome, objetivo, nº de passos) e o botão **Começar**;
  - com trilha ativa: etapa atual, o próximo passo com um botão, os passos feitos marcados e **Pausar trilha**.
- **Meta de hoje** puxa o próximo passo da trilha ativa como um item ("Trilha · Puxar conversa").
- **Um mentor apresenta** cada trilha (Puxar conversa: Cora). Com o "RPG discreto" ligado, o cartão aparece igual, só sem o mentor.
- Depois do Campo de Treino, o guia (Nina ou o mestre da classe) convida a conhecer as trilhas. Os mentores das regiões e os mestres de classe **não oferecem mais missões novas**; quem já aceitou uma termina normalmente.
- Primeira trilha: **Puxar conversa** (em `packages/shared/src/trilhas/puxar-conversa.ts`).

## Regras
- **Uma trilha ativa por vez.** Começar outra pausa a atual. Pausar e voltar não apagam nada: o que já foi feito continua feito.
- Passos em ordem. Cada passo conta só o que você fez **depois** do passo anterior (para uma mesma prática não valer por dois passos). Lição já lida antes conta na hora.
- **Sem prazo, sem streak, sem cobrança.** Nenhum texto fala em atraso. Pausar não tem culpa.
- **XP normal**: só o XP de cada prática. A trilha não dá XP extra nem tira nada.
- **Meta de hoje não volta atrás**: o passo da trilha só entra na meta se a trilha já estava ativa no começo do dia; ele fica fixo até o dia virar e conta como feito com qualquer avanço na trilha. Trilha começada hoje entra na meta amanhã.
- Sem exposição forçada e sem contato visual forçado. Passos "na vida real" são convites, com versão menor sempre possível.
- Conteúdo **genérico**, para qualquer pessoa, não centrado nos exemplos de George.
- Cada trilha tem uma área da lista única de 7 (`APP_AREAS`).

## Como escrever uma trilha nova (threads de conteúdo)
1. Copie `packages/shared/src/trilhas/puxar-conversa.ts` para `trilhas/<id>.ts`.
2. Preencha `name`, `goal`, `area`, `mentor`, `region`, as 3 etapas e o `boss` (situação + 3 a 5 degraus).
3. Cada passo é `{ title, text, cond }`. `cond` usa ids que já existem: lições `l1…l15`, práticas `m1…m6`, tarefas (`a1`, `e4`, `g3`…), monstrinhos. Tipos: `read`, `thought`, `mind`, `act`, `expPlanned`, `expDone`, `boss`.
4. Registre em `trilhas/index.ts` (array `TRAILS`) e rode `pnpm test`: o teste confere que todo id existe e que cada trilha tem 3 etapas e termina num chefe.
5. Adicione a trilha na tabela abaixo.

| Trilha | Área | Status |
|---|---|---|
| Puxar conversa | Conversa e coragem | feita |
| Falar em grupo | Conversa e coragem | feita |
| Ser mais gentil comigo | Autoestima e autocompaixão | feita |
| Sair da cabeça | Atenção plena | feita |
| Desacelerar e dormir | Corpo e sono | feita |
| Sair do modo vigia | Atenção | feita (ver abaixo) |

### Sair do modo vigia (automonitoramento)
George esclareceu (2026-12-14) que "a questão do olhar" é **automonitoramento**: ficar se vigiando como se estivesse sendo visto, principalmente em **lugares** (rua, ônibus, mercado, restaurante). Não é contato visual com uma pessoa. Isso vira uma **trilha própria**, na área **Atenção** (atenção autofocada), com lugares como cenário e o chefe sendo um lugar real que a pessoa escolhe:
- Entender: "Atenção autofocada" (l1), "O efeito holofote" (l2), "Monitorar o olhar" (l4).
- Treinar: "Três detalhes do lugar" (a6), "Ouvir o lugar por um minuto" (a7), "Sala de espera atenta" (a15).
- Na vida real: "Caminhada no ambiente" (a1), "Compras sem ajustar a postura" (a2), "Refeição sem o celular" (a14), e o chefe num lugar que a pessoa evita.
- 2026-12-14 ([spec](dentro-fora-habito-cartao.md)): "Três detalhes do lugar" virou "Atenção dentro e fora" (a17), e os passos de experimento usam o teste curto de hábito de proteção.
- Nome: **"Sair do modo vigia"**. George aprovou todas as trilhas em 2026-12-14.

**Recomendação: manter separada de "Sair da cabeça".** "Sair da cabeça" é sobre remoer (pensamentos sobre o passado ou o futuro, em qualquer lugar). O modo vigia é atenção presa em si **agora**, diante de outras pessoas. As práticas são diferentes: uma solta pensamentos, a outra leva a atenção para fora, no lugar.

## Fora de escopo
- Item ou recompensa nova no fim da trilha.
- Editar trilhas pelo admin (o conteúdo fica no código, como o Kit).
- Modo jogo e mundo aberto (congelados).

## Pronto quando
- [x] Teste: passos contam em ordem e só depois do passo anterior.
- [x] Teste: só uma trilha ativa; pausar e voltar mantém os passos feitos.
- [x] Teste: o passo da trilha na Meta de hoje fica fixo no dia e não reabre a meta.
- [x] Teste: todo id usado por uma trilha existe no conteúdo, e cada trilha tem 3 etapas e termina num chefe.
- [x] Teste: guia não oferece missões novas de mentores de região e mestres; convida para as trilhas.
- [x] Mapa mostra o cartão Trilhas; começar mostra o passo 1; a Meta de hoje mostra o passo no dia seguinte.
