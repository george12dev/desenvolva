/* Trilha "Sair do modo vigia" (spec docs/specs/trilhas.md): automonitoramento em lugares, a sensação de
   estar sendo observado na rua, no ônibus, no mercado. Não é sobre contato visual: é levar a atenção para fora. */
import type { Trail } from "../trails";

/** Toda saída do treino tem o mesmo formato, para virar costume: antes, durante e depois. */
const SAIDA = (onde: string) =>
  `${onde} Antes: em Novo experimento, escolha um hábito para largar e diga o que você acha que vai acontecer. ` +
  "Durante: se a tensão vier, abra o Kit em “Estou me vigiando” e siga o guia de 1 minuto. " +
  "Depois: registre se aconteceu (ou use Contar como foi uma saída).";

export const SAIR_DO_MODO_VIGIA: Trail = {
  id: "sair-do-modo-vigia",
  name: "Sair do modo vigia",
  goal: "Estar em lugares públicos prestando atenção no lugar, e não em como você parece.",
  area: "atencao",
  mentor: "tome",
  region: "vale",
  intro: [
    "Quem desenha mapas aprende cedo: o mundo é muito mais interessante do que a gente se vigiando.",
    "Nesta trilha você treina levar a atenção para fora, em lugares de verdade, no seu ritmo."
  ],
  stages: [
    { name: "Entender", steps: [
      { title: "O holofote", text: "Leia a lição O efeito holofote.", cond: { k: "read", id: "l2" } },
      { title: "Atenção presa em si", text: "Leia a lição Atenção autofocada.", cond: { k: "read", id: "l1" } },
      { title: "O que a mente diz em público", text: "Lembre de um lugar onde você se sente observado e registre o pensamento que aparece.", cond: { k: "thought", n: 1 } }
    ] },
    { name: "Treinar em casa", steps: [
      { title: "Sons ao redor", text: "Faça a prática Sons ao redor, de qualquer duração.", cond: { k: "mind", n: 1, ids: ["m3"] } },
      { title: "Ouvir o lugar", text: "Faça a tarefa Ouvir o lugar por um minuto, onde você estiver.", cond: { k: "act", n: 1, ids: ["a7"] } },
      { title: "Escolher um hábito de proteção", text: "Na aba Experimentos, toque em Novo experimento: escolha o que você faz para se proteger em lugares (celular na mão, fone, olhar o chão) e escreva o que acha que acontece sem ele.", cond: { k: "expPlanned", n: 1 } }
    ] },
    { name: "Na vida real", steps: [
      { title: "Atenção dentro e fora", text: "Num lugar com gente, fique uns minutos com a atenção em você e uns minutos no lugar. Depois compare.", cond: { k: "act", n: 1, ids: ["a17"] } },
      { title: "Saídas 1 e 2: lugar tranquilo", text: SAIDA("Um lugar com pouca gente: farmácia, padaria, uma rua calma."), cond: { k: "expDone", n: 2 } },
      { title: "Saídas 3 e 4: lugar com mais gente", text: SAIDA("Mercado, shopping, ônibus: onde o modo vigia costuma aparecer."), cond: { k: "expDone", n: 2 } },
      { title: "Saídas 5 e 6: ficar mais tempo", text: SAIDA("Um lugar movimentado, por 20 minutos ou mais: praça de alimentação, parque, feira."), cond: { k: "expDone", n: 2 } },
      { title: "O chefe da trilha", text: "Escolha um lugar que você evita e enfrente os degraus, um de cada vez.", cond: { k: "boss" } }
    ] }
  ],
  boss: {
    title: "Ficar num lugar movimentado sem me vigiar",
    steps: ["Passar 5 minutos no lugar, reparando em sons e cores", "Fazer algo simples ali (comprar, pedir, esperar) sem ajustar a postura", "Ficar 15 minutos com a atenção no que está acontecendo"]
  },
  farewell: "O lugar continuou o mesmo. O que mudou foi para onde você olha. Leve isso para os próximos caminhos."
};
