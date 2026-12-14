/* Trilha "Puxar conversa" (spec docs/specs/trilhas.md).
   Para escrever outra trilha: copie este arquivo, troque os textos e os ids, e registre em ./index.ts.
   Os ids precisam existir no conteúdo (o teste confere): lições l1…l15, práticas m1…m6, tarefas a1, e4, g3…
   Textos genéricos, para qualquer pessoa. Sem prazo, sem cobrança, sem contato visual forçado. */
import type { Trail } from "../trails";

export const PUXAR_CONVERSA: Trail = {
  id: "puxar-conversa",
  name: "Puxar conversa",
  goal: "Começar uma conversa curta com alguém, sem precisar de roteiro.",
  area: "conversa",
  mentor: "cora",
  region: "montanhas",
  intro: [
    "Conversa boa é a que tem duas histórias. Ninguém precisa chegar com a frase perfeita.",
    "Nesta trilha a gente vai do entender ao fazer, em passos pequenos e no seu ritmo. Sem prazo."
  ],
  stages: [
    { name: "Entender", steps: [
      { title: "Para onde vai a atenção", text: "Leia a lição Atenção autofocada. Leva 3 minutos.", cond: { k: "read", id: "l1" } },
      { title: "A confiança vem depois", text: "Leia a lição A confiança vem depois.", cond: { k: "read", id: "l13" } },
      { title: "O que a mente diz", text: "Pense em puxar conversa com alguém e registre o pensamento que aparece.", cond: { k: "thought", n: 1 } }
    ] },
    { name: "Treinar em casa", steps: [
      { title: "Uma pausa antes", text: "Faça uma pausa de atenção plena, de qualquer duração.", cond: { k: "mind", n: 1 } },
      { title: "Contar algo do seu dia", text: "Conte algo do seu dia para alguém de casa ou por mensagem.", cond: { k: "act", n: 1, ids: ["e16"] } },
      { title: "Anotar o medo antes de tentar", text: "Planeje um experimento: puxar uma conversa curta. Anote o que você acha que vai acontecer.", cond: { k: "expPlanned", n: 1 } }
    ] },
    { name: "Na vida real", steps: [
      { title: "Cumprimentar primeiro", text: "Cumprimente alguém antes de ser cumprimentado.", cond: { k: "act", n: 1, ids: ["e10"] } },
      { title: "Abrir com uma frase simples", text: "Comece uma conversa com uma frase simples sobre o que está à sua volta.", cond: { k: "act", n: 1, ids: ["g3"] } },
      { title: "Ver o que aconteceu", text: "Conclua o experimento e compare com o que você previu.", cond: { k: "expDone", n: 1 } },
      { title: "O chefe da trilha", text: "Escolha uma conversa real que você evita e enfrente os degraus, um de cada vez.", cond: { k: "boss" } }
    ] }
  ],
  boss: {
    title: "Puxar conversa com alguém que vejo sempre",
    steps: ["Cumprimentar e perguntar como a pessoa está", "Fazer uma pergunta sobre algo que ela contou", "Conversar uns 3 minutos sobre um assunto qualquer"]
  },
  farewell: "Você puxou conversa sem esperar estar pronto. Agora é só repetir quando der vontade."
};
