/* Caminho "Estou remoendo": junta num lugar só o que ajuda quando a cabeça fica girando no mesmo assunto.
   3 passos: dar nome, acalmar o corpo, fechar o ciclo. Linguagem acolhedora, sem conselho clínico,
   exemplos que servem para muita gente. Nada aqui mexe em XP. Spec: docs/specs/estou-remoendo.md */

export interface RuminationTopic {
  id: string;
  title: string;
  hint: string;
  /** O que aconteceu de verdade, sem interpretação. */
  fact: string;
  /** A história que a cabeça costuma contar. */
  story: string;
  /** Outras explicações possíveis (3). */
  others: [string, string, string];
  /** Uma frase para dizer a si. */
  selfTalk: string;
  /** Uma ação pequena e opcional. */
  action?: string;
}

export const RUMINATION_TOPICS: RuminationTopic[] = [
  {
    id: "eu", title: "Algo que eu disse ou fiz", hint: "A conversa volta várias vezes, procurando o erro.",
    fact: "Você disse ou fez uma coisa, e ela já passou.",
    story: "“Todo mundo reparou. Ficou feio. Pensaram mal de mim.”",
    others: ["Quase ninguém lembra de detalhes de uma conversa.", "Cada pessoa está mais ocupada pensando nela mesma.", "Você lembraria disso se fosse um amigo seu? Provavelmente não."],
    selfTalk: "“Fiz o que dava com o que eu sabia na hora.”",
    action: "Se foi algo que magoou alguém, um “desculpa, me expressei mal” curto resolve. Se não foi, não precisa de nada."
  },
  {
    id: "outro", title: "Alguém mudou comigo", hint: "Ficou mais quieto, seco, distante ou não respondeu.",
    fact: "A pessoa está diferente hoje. Só isso é certo.",
    story: "“Fiz algo errado. Ela está brava comigo. Não gosta mais de mim.”",
    others: ["Cansaço, fome ou um dia ruim.", "Uma preocupação dela, que nada tem a ver com você.", "Ela está ocupada e nem percebeu a diferença."],
    selfTalk: "“O humor dos outros não é um recado sobre mim.”",
    action: "Se for alguém próximo e você quiser, pergunte com leveza: “Tá tudo bem? Te achei mais quieto hoje.” Aceite a resposta que vier."
  },
  {
    id: "depois", title: "Algo que ainda vai acontecer", hint: "A cabeça ensaia a cena de novo e de novo.",
    fact: "Ainda não aconteceu. Agora, você está aqui.",
    story: "“Vai dar errado. Vou travar. Vão perceber.”",
    others: ["A maioria das previsões ruins não se confirma.", "Se der branco, dá para dizer: “um segundo, perdi a ideia”.", "Ensaiar demais costuma aumentar o medo, não diminuir."],
    selfTalk: "“Posso sentir medo e ir mesmo assim.”",
    action: "Separe uma coisa pequena que depende de você (horário, roupa, uma frase) e solte o resto."
  }
];

/** Os 3 passos, na ordem. */
export const RUMINATION_STEPS: { title: string; hint: string }[] = [
  { title: "Dê nome", hint: "Diga para si: “estou remoendo”. Sobre o que é?" },
  { title: "Acalme o corpo", hint: "Um minuto respirando devagar, soltando o ar por mais tempo do que puxou." },
  { title: "Feche o ciclo", hint: "Escreva o que aprendeu em uma frase, ou mude de atividade." }
];

/** Ideias curtas para mudar de atividade (passo 3). */
export const RUMINATION_SWITCH: string[] = [
  "Beber um copo de água devagar.",
  "Andar dois minutos, mesmo que seja dentro de casa.",
  "Arrumar uma coisa pequena: a mesa, a cama, uma gaveta.",
  "Pôr uma música e prestar atenção num instrumento.",
  "Mandar mensagem para alguém sobre outro assunto."
];

/** Segundos da respiração do passo 2. */
export const RUMINATION_BREATH_SECS = 60;
