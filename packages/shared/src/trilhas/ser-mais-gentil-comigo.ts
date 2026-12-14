/* Trilha "Ser mais gentil comigo" (spec docs/specs/trilhas.md): trocar a voz dura do crítico interno
   por uma voz de apoio, sobretudo depois de erros e momentos constrangedores. */
import type { Trail } from "../trails";

export const SER_MAIS_GENTIL_COMIGO: Trail = {
  id: "ser-mais-gentil-comigo",
  name: "Ser mais gentil comigo",
  goal: "Falar consigo, depois de um erro, como você falaria com um amigo.",
  area: "estima",
  mentor: "seneca",
  region: "jardim",
  intro: [
    "Cuidar de si não é moleza. É o que dá força para tentar de novo.",
    "Nesta trilha você treina uma voz mais justa por dentro, em passos pequenos."
  ],
  stages: [
    { name: "Entender", steps: [
      { title: "Autocompaixão não é moleza", text: "Leia a lição Autocompaixão não é moleza.", cond: { k: "read", id: "l11" } },
      { title: "Valor sem condição", text: "Leia a lição Autoestima sem condição.", cond: { k: "read", id: "l10" } },
      { title: "Dar nome ao crítico", text: "Faça a tarefa Dar nome ao crítico interno.", cond: { k: "act", n: 1, ids: ["i1"] } }
    ] },
    { name: "Treinar em casa", steps: [
      { title: "O que eu diria a um amigo", text: "Faça a tarefa O que eu diria a um amigo.", cond: { k: "act", n: 1, ids: ["i2"] } },
      { title: "Mão no peito", text: "Faça a tarefa Mão no peito.", cond: { k: "act", n: 1, ids: ["i3"] } },
      { title: "Coisas de valor", text: "Anote duas coisas no Inventário de Valor.", cond: { k: "inv", n: 2 } }
    ] },
    { name: "Na vida real", steps: [
      { title: "Uma frase de apoio", text: "Depois de um erro do dia a dia, faça a tarefa Uma frase de apoio depois de um erro.", cond: { k: "act", n: 1, ids: ["i4"] } },
      { title: "Responder ao crítico", text: "Quando o crítico interno falar, registre o pensamento e uma resposta mais justa.", cond: { k: "thought", n: 1 } },
      { title: "Errar sem pedir desculpa demais", text: "Num erro pequeno, peça desculpa uma vez só e siga.", cond: { k: "act", n: 1, ids: ["d10"] } },
      { title: "O chefe da trilha", text: "Escolha uma situação em que você costuma se cobrar e enfrente os degraus, um de cada vez.", cond: { k: "boss" } }
    ] }
  ],
  boss: {
    title: "Ser gentil comigo depois de um tropeço",
    steps: ["Notar a voz dura logo depois do tropeço", "Dizer a mim mesmo uma frase de apoio", "Seguir o dia sem repassar o tropeço"]
  },
  farewell: "A voz de dentro ficou mais justa. Ela vai escorregar às vezes, e tudo bem: é só voltar."
};
