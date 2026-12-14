# Uma qualidade sua, todo dia

> Status: feita · Data: 2026-12-14 · PR: #71

## Por quê
George percebeu que quem tem autoestima mais alta pensa de forma mais realista, sente e age melhor. Pediu "um lembrete diário que te motive e que você consiga falar qualidades suas".

## O que muda
- **Cartão pequeno no Hoje**, abaixo do "O que treinar agora": "Uma qualidade sua".
  - Uma pergunta por dia, que muda entre 7 (fica a mesma o dia todo).
  - Um campo de uma linha. Abaixo, "Não vem nada? Toque em uma": 12 qualidades prontas que preenchem o campo.
  - Botões: **Guardar** e **Hoje não**.
  - Guardar põe a frase no **Inventário de Valor** que já existe (categoria da pergunta). Mesmo XP de hoje: 1 por dia.
  - Depois de guardar, o cartão agradece e, se houver, mostra **uma frase antiga** da pessoa ("Você já escreveu: ..."). Isso é o "lembrete que motiva": ler o que você mesmo disse.
- **Lembrete fora do app** (o que já existe): no **último horário do dia**, se a Meta de hoje já está feita e a qualidade ainda não, chega a pergunta do dia em vez de nada.

## Regras
- Nada de elogio vazio ("você é incrível"). A pergunta pede algo **real**: algo que você fez, que alguém disse, que você usou.
- Perguntas genéricas, que funcionam em dia ruim. Nada preso a "ontem": "recentemente", "esta semana", "alguma vez".
- Sempre com saída fácil: lista pronta ou "Hoje não", sem culpa e sem contador de dias.
- Some do Hoje no dia em que já tem algo novo no Inventário de Valor, ou depois de "Hoje não".
- Não entra na Meta de hoje (a meta não muda de tamanho).
- No recomeço (3+ dias sem nada), o cartão não aparece.

## Fora de escopo
- Lembrete separado, com horário próprio.
- Interruptor no Perfil (o cartão é pequeno; "Hoje não" basta por enquanto).
- Perguntas pelo admin.

## Pronto quando
- [x] Teste: mesma pergunta o dia todo, muda no dia seguinte, as 7 aparecem.
- [x] Teste: o cartão some com algo no Inventário hoje; volta no dia seguinte.
- [x] Teste: o push do último horário pergunta a qualidade só com a meta feita e sem qualidade hoje.
- [x] Textos sem cobrança ("precisa", "deve", "!").
- [x] e2e: responder no Hoje guarda no Inventário de Valor.
