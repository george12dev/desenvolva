/* Trilha "Sair da cabeça" (spec docs/specs/trilhas.md): ruminação, o replay depois de um evento e a
   preocupação que gira em círculo. Diferente de "Sair do modo vigia": aqui o assunto são pensamentos sobre
   o passado ou o futuro, em qualquer lugar. */
import type { Trail } from "../trails";

export const SAIR_DA_CABECA: Trail = {
  id: "sair-da-cabeca",
  name: "Sair da cabeça",
  goal: "Notar quando a mente fica remoendo e voltar para o que você está fazendo.",
  area: "plena",
  mentor: "lia",
  region: "floresta",
  intro: [
    "O pensamento repetitivo parece resolver alguma coisa, mas só anda em círculo.",
    "Nesta trilha você aprende a notar o círculo e a sair dele, sem brigar com a mente."
  ],
  stages: [
    { name: "Entender", steps: [
      { title: "O replay", text: "Leia a lição O replay depois do evento.", cond: { k: "read", id: "l14" } },
      { title: "Não é esvaziar a mente", text: "Leia a lição Mindfulness não é esvaziar a mente.", cond: { k: "read", id: "l7" } },
      { title: "Dar nome ao assunto", text: "Quando a mente começar a remoer, registre o pensamento.", cond: { k: "thought", n: 1 } }
    ] },
    { name: "Treinar em casa", steps: [
      { title: "Observar pensamentos", text: "Faça a prática Observar pensamentos.", cond: { k: "mind", n: 1, ids: ["m4"] } },
      { title: "Deixar o pensamento passar", text: "Faça a tarefa Deixar o pensamento passar.", cond: { k: "act", n: 1, ids: ["b4"] } },
      { title: "Um horário para a preocupação", text: "Faça a tarefa Limite de tempo para a preocupação.", cond: { k: "act", n: 1, ids: ["f13"] } }
    ] },
    { name: "Na vida real", steps: [
      { title: "Narrar a cena", text: "Num momento de replay, faça a tarefa Narrar a cena por dentro.", cond: { k: "act", n: 1, ids: ["a8"] } },
      { title: "Uma coisa de cada vez", text: "Faça a tarefa Uma tarefa de cada vez.", cond: { k: "act", n: 1, ids: ["b8"] } },
      { title: "Sem replay depois", text: "Depois de um encontro, faça a tarefa Sem replay depois.", cond: { k: "act", n: 1, ids: ["e9"] } },
      { title: "O chefe da trilha", text: "Escolha um momento em que você costuma remoer e enfrente os degraus, um de cada vez.", cond: { k: "boss" } }
    ] }
  ],
  boss: {
    title: "Sair do replay depois de um encontro",
    steps: ["Notar que comecei a repassar a cena", "Dar nome ao assunto e respirar um minuto", "Voltar para uma atividade com as mãos ou os pés"]
  },
  farewell: "A mente vai continuar oferecendo replays. Agora você sabe que pode recusar e voltar."
};
