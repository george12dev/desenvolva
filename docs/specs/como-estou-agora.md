# Como estou agora (medidor do dia)

> Status: feita · Data: 2026-12-14 · PR: #76

## Por quê
George quer registrar a ansiedade e o humor quantas vezes quiser durante o dia, ver como o dia e a semana foram,
e receber uma sugestão conforme o momento.

## O que muda
- **Hoje:** uma linha discreta logo acima do Kit: "Como você está agora?". Mostra quantos registros já tem hoje.
  Não é um cartão novo nem item da meta.
- **Registrar (2 toques):** ansiedade de 0 a 10 e "Registrar". Humor em 5 carinhas é opcional (3º toque).
- **Logo depois, UMA sugestão** conforme a ansiedade:
  - 0 a 3: seguir a meta de hoje (fecha e volta para o Hoje).
  - 4 a 6: abrir o Kit em "O que está acontecendo agora?" (o que já existe).
  - 7 a 10: respirar 3 minutos (a pausa "Respirar" do Kit).
  - Se os 3 últimos registros, em até 3 dias, forem 8 ou mais: uma frase gentil sobre psicólogo e o CVV (188).
- **Seu dia:** abaixo da sugestão, os registros de hoje com a hora.
- **Evolução:** seção "Como você esteve" com a média de cada um dos últimos 7 dias, quantos registros e quantas
  práticas teve no dia, e a média desta semana ao lado da anterior. Texto neutro, sem concluir causa.

## Regras
- **Nunca dá XP**, não entra em conquista, nível, meta do dia ou "dias com prática".
- Sem sequência, sem lembrete e sem cobrança. Não registrar não muda nada.
- O texto nunca diz que o objetivo é baixar a ansiedade.
- Não é diagnóstico: a frase de apoio só aparece depois de 3 registros altos seguidos.
- Dado sensível (LGPD): fica só na conta da pessoa, entra na exportação e na exclusão da conta.
- No máximo 30 registros por dia (evita toque repetido sem querer).

## Escolhas de desenho (a mais simples)
- **Sem nota de texto:** para escrever, o app já tem "Registrar pensamento". Menos campo, menos dado sensível.
- **Não entra no Kit:** a primeira tela do Kit tem no máximo 6 opções e já está cheia. A sugestão de nível médio
  é que leva ao Kit.
- **Humor não muda a sugestão:** fica só para ver no dia. Uma regra só é mais fácil de entender.

## Fora de escopo
- Lembretes ou notificações pedindo registro.
- Gráfico por hora, correlações ou "o que melhorou sua ansiedade".
- Editar ou apagar um registro (a exclusão da conta apaga tudo).

## Pronto quando
- [x] Registro grava em `moods`, sem XP, com humor opcional.
- [x] A sugestão muda com a faixa (0–3, 4–6, 7–10) e a frase de apoio só aparece após 3 altos seguidos.
- [x] Evolução mostra os 7 dias e a comparação com a semana anterior.
