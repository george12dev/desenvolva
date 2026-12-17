/* Trilha "Olhar livre em 4 semanas" (spec docs/specs/olhar-4-semanas.md): um plano curto para parar de se
   vigiar em público, uma etapa por semana, só com peças que já existem. As semanas são um ritmo sugerido:
   cada passo se marca sozinho quando é feito. Não existe jeito certo de olhar, então nada aqui dá nota ao olhar. */
import type { Trail } from "../trails";

/** Uma saída com previsão e "como foi": o teste curto de hábito, no lugar da semana. */
const SAIDA = (onde: string) =>
  `${onde} Antes: em Testar um hábito, escolha um hábito de proteção para largar e escreva o que acha que vai acontecer. ` +
  "Depois: conte como foi. Se a tensão vier, o Kit tem o guia “Estou me vigiando”.";

export const OLHAR_LIVRE: Trail = {
  id: "olhar-livre",
  name: "Olhar livre em 4 semanas",
  goal: "Parar de vigiar o próprio olhar e deixar a atenção ir para o lugar.",
  area: "atencao",
  mentor: "tome",
  region: "vale",
  intro: [
    "Quatro semanas, um passo de cada vez: primeiro largar a regra, depois a rua tranquila, o lugar cheio e o lugar difícil.",
    "Não existe jeito certo de olhar. Se uma semana levar mais tempo, tudo bem."
  ],
  stages: [
    { name: "Semana 1: largar a regra", steps: [
      { title: "Não existe jeito certo de olhar", text: "Leia a lição Monitorar o olhar. A ideia é largar a regra, não trocar por outra.", cond: { k: "read", id: "l4" } },
      { title: "Atenção para fora, em casa", text: "Faça a prática Sons ao redor, de qualquer duração.", cond: { k: "mind", n: 1, ids: ["m3"] } },
      { title: "Ouvir o lugar", text: "Onde você estiver, faça a tarefa Ouvir o lugar por um minuto.", cond: { k: "act", n: 1, ids: ["a7"] } }
    ] },
    { name: "Semana 2: rua tranquila", steps: [
      { title: "Deixar o olhar passear", text: "Numa rua calma, faça o desafio Deixar o olhar passear. No fim, se quiser, responda quanto ficou se vigiando.", cond: { k: "act", n: 1, ids: ["a18"] } },
      { title: "Uma saída com previsão", text: SAIDA("Um lugar com pouca gente: padaria, farmácia, uma rua calma."), cond: { k: "expPlanned", n: 1 } },
      { title: "Como foi a saída", text: "Conte o que aconteceu de fato, comparando com a previsão.", cond: { k: "expDone", n: 1 } }
    ] },
    { name: "Semana 3: lugar cheio", steps: [
      { title: "Atenção dentro e fora", text: "Num lugar com gente, fique uns minutos com a atenção em você e uns minutos no lugar. Depois compare.", cond: { k: "act", n: 1, ids: ["a17"] } },
      { title: "Shopping sem regra para o olhar", text: "Faça o desafio Shopping sem regra para o olhar (vale mercado ou feira).", cond: { k: "act", n: 1, ids: ["a19"] } },
      { title: "Saída num lugar cheio", text: SAIDA("Mercado, ônibus, praça de alimentação: onde o modo vigia costuma aparecer."), cond: { k: "expDone", n: 1 } }
    ] },
    { name: "Semana 4: lugar difícil", steps: [
      { title: "Olhar para trás", text: "Na aba Evolução, veja o cartão Quanto você se vigiou. Depois, em Praticar, escreva um registro curto no diário: o que mudou desde a semana 1.", cond: { k: "journal", n: 1 } },
      { title: "O chefe da trilha", text: "Escolha um lugar que você evita e faça os degraus, um de cada vez. Versão menor sempre vale.", cond: { k: "boss" } }
    ] }
  ],
  boss: {
    title: "Ficar num lugar que eu evito, com o olhar livre",
    steps: ["Passar 5 minutos no lugar, reparando em sons e cores", "Deixar o olhar passear por lá, sem regra", "Fazer algo simples ali (comprar, pedir, esperar) e ficar 15 minutos com a atenção no que acontece"]
  },
  farewell: "Quatro semanas olhando para o mundo, e não para você. O hábito de vigiar pode voltar às vezes; agora você sabe o caminho de volta."
};
