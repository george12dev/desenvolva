/* Trilha "Falar em grupo" (spec docs/specs/trilhas.md): dar uma opinião, fazer uma pergunta ou comentar
   numa roda, numa reunião ou numa aula. Sem precisar falar bonito nem ser o centro. */
import type { Trail } from "../trails";

export const FALAR_EM_GRUPO: Trail = {
  id: "falar-em-grupo",
  name: "Falar em grupo",
  goal: "Dizer algo numa conversa em grupo, numa aula ou numa reunião, mesmo sem a frase perfeita.",
  area: "conversa",
  mentor: "marco",
  region: "horizonte",
  intro: [
    "Numa roda, ninguém está te dando nota. Cada um está ocupado com o que vai dizer.",
    "Nesta trilha você vai do comentário pequeno à fala em voz alta, um degrau de cada vez."
  ],
  stages: [
    { name: "Entender", steps: [
      { title: "O holofote", text: "Leia a lição O efeito holofote.", cond: { k: "read", id: "l2" } },
      { title: "Escudos que pesam", text: "Leia a lição Comportamentos de segurança.", cond: { k: "read", id: "l3" } },
      { title: "O que a mente diz antes de falar", text: "Pense em falar num grupo e registre o pensamento que aparece.", cond: { k: "thought", n: 1 } }
    ] },
    { name: "Treinar em casa", steps: [
      { title: "Falar um gosto seu", text: "Conte a alguém algo de que você gosta.", cond: { k: "act", n: 1, ids: ["e17"] } },
      { title: "Comentar no grupo", text: "Mande um comentário curto num grupo de mensagens (turma, trabalho, família).", cond: { k: "act", n: 1, ids: ["e20"] } },
      { title: "Anotar o medo antes de falar", text: "Planeje um experimento: falar uma vez num grupo. Anote o que você acha que vai acontecer.", cond: { k: "expPlanned", n: 1 } }
    ] },
    { name: "Na vida real", steps: [
      { title: "Um comentário espontâneo", text: "Faça um comentário curto numa conversa, sem ensaiar.", cond: { k: "act", n: 1, ids: ["e2"] } },
      { title: "Uma fala na roda", text: "Diga algo numa conversa em grupo, do tamanho que der.", cond: { k: "act", n: 1, ids: ["e5"] } },
      { title: "Ver o que aconteceu", text: "Conclua o experimento e compare com o que você imaginou.", cond: { k: "expDone", n: 1 } },
      { title: "O chefe da trilha", text: "Escolha um grupo real (aula, reunião, amigos) e enfrente os degraus, um de cada vez.", cond: { k: "boss" } }
    ] }
  ],
  boss: {
    title: "Dar minha opinião num grupo",
    steps: ["Concordar em voz alta com alguém do grupo", "Fazer uma pergunta para o grupo", "Dizer o que eu penso sobre o assunto"]
  },
  farewell: "Sua voz cabe na roda. Ela não precisa ser a mais alta, só precisa estar lá."
};
