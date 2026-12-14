# Trilhas e ações à vista

> Status: feita · Data: 2026-12-14 · PR: #75

## Por quê
George: "eu sinto também que as trilhas estão muito escondidas. Ou seja, além dela existem ações que estão um pouco escondidas."

## Revisão (antes)
| O que | Onde estava | Toques a partir do Hoje |
|---|---|---|
| Trilhas (começar ou ver o passo) | Aba **Mapa**, que não diz "trilhas" | 1, mas sem pista do nome |
| Trilhas com o RPG discreto | A aba Mapa some; não há caminho pela navegação | só pelo endereço |
| Passo da trilha começada hoje | Não aparece no Hoje até o dia seguinte | 1 (Mapa) |
| Registrar pensamento | Praticar → Laboratório → Registrar pensamento | 3 |
| Testar um hábito | Praticar → Laboratório → Testar um hábito | 3 |
| Chefes | Mapa, bem no fim da página | 1 + rolar muito |
| Evolução | Personagem → botão na ficha, ou Hoje → Ver mais → Ver evolução | 2 |
| Atenção plena, Autoestima, Ler | Praticar → faixa de cima | 2 |
| Desafios graduais, áreas novas | Praticar → seção recolhida | 2 |
| Baixar diário, lembretes | Perfil (ícone no topo) | 2 |

O maior problema: as trilhas são o caminho principal, mas moram numa aba com outro nome e somem com o RPG discreto. Depois, as duas ações mais usadas do Laboratório pedem 3 toques.

## O que muda
- **Aba "Mapa" vira "Trilhas"** e aparece sempre, também com o RPG discreto. A página abre com a trilha; o mapa, os mentores e os chefes continuam embaixo (com o RPG visível).
- **Hoje** mostra o cartão **"Sua trilha"** (nome, passo atual e um botão) quando há trilha ativa e ela ainda não está na Meta de hoje (ex.: começou hoje). Nesse caso o cartão "O que treinar agora" sai, para o Hoje não ganhar mais um item.
- **Praticar** ganha, no topo de Tarefas, um cartão com 2 botões: **Registrar pensamento** e **Testar um hábito** (2 toques em vez de 3).
- **Seu caminho no app** (RPG discreto) ganha o passo "Começar uma trilha".

## Regras
- Nenhuma lista nova de categorias. Mesmo número de abas (4).
- Hoje não ganha item novo: o cartão da trilha troca de lugar com "O que treinar agora".
- Trilha sem prazo e sem cobrança, como na [spec das trilhas](trilhas.md).

## Fora de escopo
- Mudar a página do mapa, mentores ou chefes (modo jogo e mundo aberto congelados).
- Mover itens do Perfil.

## Pronto quando
- [x] A navegação mostra Hoje, Trilhas, Praticar e Personagem; com o RPG discreto, Trilhas continua lá.
- [x] e2e: começar uma trilha e ver "Sua trilha" no Hoje no mesmo dia, com o botão do passo.
- [x] e2e: Praticar mostra Registrar pensamento e Testar um hábito no topo.
- [x] Screenshots antes/depois no PR.
