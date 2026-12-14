# Perguntas simples nos experimentos

> Status: feita · Data: 2026-12-14 · PR: #74

## Por quê
George, no teste de hábito: "eu não entendi essa pergunta: O que você prevê que acontece sem ele?". Palavras como "previsão", "crença" e "comportamento de segurança" soam técnicas.

## O que muda
- **Teste de hábito, passo 3**: a pergunta vira "Sem esse hábito, o que você acha que vai acontecer?". Logo abaixo, opções prontas para tocar (`FEAR_OPTIONS`: "Vão perceber que estou nervoso", "Vou travar", "Alguém vai comentar ou rir", "Vão achar estranho", "Vou ficar mal e ter que sair"). Tocar preenche o campo; dá para editar ou escrever outra coisa.
- **Experimento completo**: as mesmas opções no passo do medo, e os textos trocam "previsão" por "o que você imaginou", "crença" por "quanto acredita", "comportamentos de segurança" por "o que você faz para se proteger", "fatos/interpretações" por "o que você viu e ouviu / o que imaginou que pensaram".
- Mesma troca de palavras no detalhe do experimento, na Evolução, no diário em PDF, nas trilhas, no guia do Rui e nas técnicas do Kit ligadas a experimento.

## Regras
- Frases curtas, do dia a dia, sem jargão.
- Nada muda em XP, dados ou fluxo: só texto e as opções prontas.
- No máximo 6 opções prontas.

## Fora de escopo
- Nomes de técnicas, itens e monstros do RPG (congelado).
- Conteúdo que já está no banco de produção: mudar o seed não altera itens existentes (tarefas c2/c4 e a lição sobre experimentos se ajustam no Admin, se quiser).

## Pronto quando
- [x] O teste de hábito mostra a pergunta nova e as opções; tocar numa opção preenche o campo.
- [x] Nenhum texto do Laboratório usa "previsão", "prevê" ou "crença".
- [x] Teste: `FEAR_OPTIONS` tem até 6 opções curtas.
