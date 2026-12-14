/* Trilha "Desacelerar e dormir" (spec docs/specs/trilhas.md): baixar o ritmo no fim do dia e cuidar do sono
   com hábitos simples. Não é tratamento de insônia: se o sono vai mal há semanas, vale procurar um profissional. */
import type { Trail } from "../trails";

export const DESACELERAR_E_DORMIR: Trail = {
  id: "desacelerar-e-dormir",
  name: "Desacelerar e dormir",
  goal: "Ter um fim de dia mais calmo e um jeito simples de chegar ao sono.",
  area: "corpo",
  mentor: "yara",
  region: "floresta",
  intro: [
    "Ninguém dorme na força. O sono vem quando o corpo entende que pode baixar a guarda.",
    "Nesta trilha você monta um fim de dia mais calmo, um hábito de cada vez."
  ],
  stages: [
    { name: "Entender", steps: [
      { title: "Não é esvaziar a mente", text: "Leia a lição Mindfulness não é esvaziar a mente.", cond: { k: "read", id: "l7" } },
      { title: "Um horário para acordar", text: "Faça a tarefa Um horário para acordar.", cond: { k: "act", n: 1, ids: ["h7"] } },
      { title: "O que aparece na hora de deitar", text: "Registre um pensamento que costuma aparecer quando você deita.", cond: { k: "thought", n: 1 } }
    ] },
    { name: "Treinar em casa", steps: [
      { title: "Saída longa", text: "Faça a tarefa Respiração com saída longa.", cond: { k: "act", n: 1, ids: ["h1"] } },
      { title: "Consciência corporal", text: "Faça a prática Consciência corporal, de qualquer duração.", cond: { k: "mind", n: 1, ids: ["m2"] } },
      { title: "Relaxar por partes", text: "Faça a tarefa Relaxar por partes.", cond: { k: "act", n: 1, ids: ["h3"] } }
    ] },
    { name: "Na vida real", steps: [
      { title: "Luz pela manhã", text: "Faça a tarefa Luz e movimento pela manhã.", cond: { k: "act", n: 1, ids: ["h5"] } },
      { title: "Desligar a tela", text: "Faça a tarefa Desligar a tela antes de deitar.", cond: { k: "act", n: 1, ids: ["h4"] } },
      { title: "Corpo antes de dormir", text: "Na cama, faça a tarefa Corpo antes de dormir.", cond: { k: "act", n: 1, ids: ["b7"] } },
      { title: "O chefe da trilha", text: "Escolha um fim de dia real e enfrente os degraus, um de cada vez.", cond: { k: "boss" } }
    ] }
  ],
  boss: {
    title: "Um fim de dia calmo, do jantar até deitar",
    steps: ["Escolher a hora de desligar as telas", "Fazer algo calmo nos últimos 30 minutos", "Deitar e respirar devagar, sem cobrar o sono"]
  },
  farewell: "Seu fim de dia tem um caminho agora. Nas noites ruins, é só voltar a ele, sem cobrança."
};
