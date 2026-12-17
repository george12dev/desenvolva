# Três pilares: Menos preocupação. Mais vida.

> Status: decidida · Data: 2026-12-17 · PR: (passo 1)

## Por quê
George quer que o Desenvolva deixe de parecer uma coleção de tarefas, lições e ferramentas soltas e vire uma jornada
para "pensar menos em como estou sendo percebido e participar mais da própria vida". O app também não deve ser
vendido só como app de ansiedade social, nem como tratamento.

Plano completo (auditoria e proposta, aprovado por George em 17/12): https://claude.ai/artifact/KoFEEYDk8k4q3iy1Kshcxp

## Os pilares
| Pilar | Em uma frase | Módulos | Trilhas |
|---|---|---|---|
| 1 · Liberdade para ser você | Pensar menos em como você está sendo visto | A | olhar-livre, sair-do-modo-vigia, sair-da-cabeca |
| 2 · Confiança e espontaneidade | Agir mais, sem ensaiar tanto | E, G | puxar-conversa, falar-em-grupo |
| 3 · Relação consigo mesmo | Se cobrar menos e se tratar melhor | D, I | ser-mais-gentil-comigo |
| Apoio (serve aos três) | | B, C, F, H, J | desacelerar-e-dormir |

O experimento não é pilar: é o motor dos três. Código: `packages/shared/src/pillars.ts`.

## Decisões de George (17/12)
- Abas: Hoje, Experimentos, Praticar, Você.
- RPG (nível, classe, personagem, mapa) fica em Você, fora do Hoje.
- A pergunta "Quanto você ficou se vigiando?" sai; o histórico fica.
- Nova tabela de XP: vida real vale mais (experimento 50, desafio 30, leitura 5, reflexão 10), só daqui para frente.

## Ordem (um PR por passo, cada um com spec própria quando muda tela)
1. Pilares no código e novo posicionamento (este).
2. Experimento em dois momentos e "Fazer como experimento" nos desafios.
3. Hoje novo: 3 portas, "Como foi?" e uma sugestão.
4. Personalização pelos pilares no lugar de "Meu foco".
5. Abas novas.
6. Simplificações (esconder o que saiu da tela).
7. Nova tabela de XP.
8. Evolução reorganizada.

## Regras
- O pilar decide o que o app sugere; não cria uma área nova para navegar.
- Pilar 1 é sobre participar, não fiscalizar: o app não pede para medir o olhar.
- Nada é apagado do banco. Só colunas novas e opcionais.
- Textos: desenvolvimento pessoal com práticas inspiradas em abordagens psicológicas. Nunca prometer cura nem substituir terapia.

## Passo 1: o que muda
- `pillars.ts`: os 3 pilares, `TAGLINE`, e o pilar de cada módulo, lição e trilha.
- "Menos preocupação. Mais vida." nas boas-vindas, entrar, Sobre, Perfil, manifesto e descrição da página.
- Sobre, Termos e README deixam de falar só de ansiedade social.
- Texto estoico: "Na ansiedade social" vira "No dia a dia".

## Fora de escopo (passo 1)
- Nenhuma tela nova, nenhuma mudança de XP ou de navegação.
- A pergunta da quinzena continua igual, para o histórico continuar comparável.

## Pronto quando
- [x] Teste `packages/shared/test/pillars.test.ts`: todo módulo tem pilar ou é apoio; cada pilar tem tarefas.
- [x] Boas-vindas e Sobre mostram "Menos preocupação. Mais vida."
