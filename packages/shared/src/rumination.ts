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
    id: "passado", title: "Algo que já aconteceu", hint: "Um erro, uma conversa, uma decisão. A cabeça volta procurando o que deu errado.",
    fact: "Já aconteceu. O que passou não muda; o que vem agora, sim.",
    story: "“Eu devia ter feito diferente. Foi tudo culpa minha.”",
    others: ["Você decidiu com o que sabia naquela hora.", "A memória costuma deixar o momento pior do que foi.", "Repassar não muda o que aconteceu. Aprender uma coisa já basta."],
    selfTalk: "“Fiz o que dava com o que eu sabia na hora.”",
    action: "Se dá para consertar algo, escolha um passo pequeno. Se não dá, anote o que aprendeu e solte."
  },
  {
    id: "futuro", title: "Algo que pode acontecer", hint: "Trabalho, saúde, dinheiro, uma prova, um compromisso. A cabeça ensaia o pior.",
    fact: "Ainda não aconteceu. Agora, você está aqui.",
    story: "“Vai dar errado. E se acontecer o pior?”",
    others: ["A maioria das previsões ruins não se confirma.", "Se algo der errado, você lida na hora, como já lidou antes.", "Pensar mais não dá mais controle, só mais cansaço."],
    selfTalk: "“Posso sentir medo e seguir mesmo assim.”",
    action: "Separe uma coisa pequena que depende de você hoje e solte o resto."
  },
  {
    id: "pessoa", title: "Alguém ou uma relação", hint: "Família, trabalho, amizade ou amor: algo que a pessoa fez, disse ou deixou de fazer.",
    fact: "Você sabe o que a pessoa fez ou disse. O motivo, ainda não.",
    story: "“É por minha causa. Pensam mal de mim.”",
    others: ["Cada pessoa tem o próprio dia, cansaço e preocupações.", "O que ela fez pode não ter nada a ver com você.", "Falta informação, e a cabeça preenche com o pior."],
    selfTalk: "“Não preciso adivinhar o que o outro pensa.”",
    action: "Se for importante e você quiser, pergunte com calma. Se não, deixe para olhar depois, com a cabeça mais fria."
  },
  {
    id: "varios", title: "Não sei / várias coisas", hint: "A cabeça pula de um assunto para outro, sem parar.",
    fact: "Você está remoendo. Perceber isso já é o primeiro passo.",
    story: "“Preciso resolver tudo isso agora.”",
    others: ["Nem tudo precisa de resposta hoje.", "Cansaço, fome e sono deixam qualquer assunto mais pesado.", "Escrever tira o assunto da cabeça e põe no papel."],
    selfTalk: "“Um pensamento é só um pensamento, não uma ordem.”",
    action: "Anote numa lista tudo o que está girando. Escolha um só item para olhar depois."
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
