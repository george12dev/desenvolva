/* Kit de bolso por situação: momentos reais de ansiedade social, cada um com 3 passos curtos, frases prontas
   e as técnicas do Kit que ajudam. Linguagem acolhedora, sem conselho clínico, sem forçar exposição nem
   contato visual. Nada aqui mexe em XP. Spec: docs/specs/kit-de-bolso.md
   O replay depois de uma conversa saiu daqui: virou o caminho "Estou remoendo" (rumination.ts). */

export interface KitSituation {
  id: string;
  title: string;
  /** Como a situação aparece, em uma frase. */
  hint: string;
  /** Três passos curtos, na ordem. */
  steps: [string, string, string];
  /** Frases ou ações prontas, que servem para muita gente. */
  phrases: string[];
  /** Técnicas do Kit (ids de SKILLS) que ajudam aqui. */
  skills: string[];
}

export const KIT_SITUATIONS: KitSituation[] = [
  {
    id: "chegar", title: "Chegar num lugar cheio", hint: "Festa, sala de espera, evento, primeiro dia.",
    steps: [
      "Antes de entrar, três respirações lentas, soltando o ar devagar.",
      "Ao entrar, note três coisas do lugar: uma cor, um som, um cheiro.",
      "Escolha uma ação pequena: pegar uma água, cumprimentar uma pessoa, achar um lugar."
    ],
    phrases: ["“Oi, tudo bem? Cheguei agora.”", "“Você sabe onde fica a água?”", "Tudo bem ficar um tempo só observando. Chegar já conta."],
    skills: ["ancora", "cronista", "foco"]
  },
  {
    id: "conhecer", title: "Conversar com quem você conhece pouco", hint: "Colega, vizinho, amigo de amigo.",
    steps: [
      "Comece pelo que vocês têm em comum agora: o lugar, a espera, o evento.",
      "Faça uma pergunta aberta e ouça a resposta até o fim.",
      "Responda a partir do que a pessoa disse, não do que você ensaiou."
    ],
    phrases: ["“Como você conhece o pessoal daqui?”", "“E o seu fim de semana, como foi?”", "“Essa fila não anda, né?”"],
    skills: ["assunto", "pergunta", "escuta"]
  },
  {
    id: "branco", title: "Deu branco ou ficou em silêncio", hint: "Você não sabe o que dizer e o silêncio parece enorme.",
    steps: [
      "Lembre: silêncio curto é normal, e a outra pessoa também está nele.",
      "Volte à última coisa que a pessoa falou.",
      "Pergunte mais sobre aquilo ou conte algo seu, bem curto."
    ],
    phrases: ["“Você falou de uma viagem agora há pouco, como foi?”", "“Perdi o fio, do que a gente estava falando?”", "“Sabe que eu também gosto disso?”"],
    skills: ["escuta", "pergunta", "revelacao"]
  },
  {
    id: "grupo", title: "Falar numa reunião, aula ou roda", hint: "Você quer falar, mas o momento certo nunca chega.",
    steps: [
      "Escolha uma coisa curta para dizer. Não precisa ser brilhante.",
      "Tente falar cedo: esperar o momento perfeito costuma deixar tudo mais pesado.",
      "Depois de falar, volte a ouvir. Não precisa avaliar como foi."
    ],
    phrases: ["“Concordo com o que você falou.”", "“Posso fazer uma pergunta?”", "“Uma ideia: e se a gente…”"],
    skills: ["semensaio", "revelacao", "escuta"]
  },
  {
    id: "apresentar", title: "Apresentar algo ou falar em público", hint: "Trabalho da faculdade, reunião, brinde, discurso curto.",
    steps: [
      "Antes, pense no que você quer que as pessoas entendam, não em como vai parecer.",
      "Na hora, sinta os pés no chão e fale como se explicasse para uma pessoa só.",
      "Se errar, corrija com uma frase simples e siga."
    ],
    phrases: ["“Deixa eu explicar de outro jeito.”", "“Perdi a ideia, um segundo.”", "“Boa pergunta. Vou pensar e te respondo depois.”"],
    skills: ["premeditatio", "varredura", "imperfeicao"]
  },
  {
    id: "ligacao", title: "Fazer uma ligação ou mandar áudio", hint: "Marcar consulta, falar com atendimento, responder um áudio.",
    steps: [
      "Anote em uma linha o que você precisa dizer ou pedir.",
      "Ligue antes de pensar demais: ensaio longo costuma aumentar o medo.",
      "Se travar, leia a sua linha. Tudo bem ler."
    ],
    phrases: ["“Oi, eu queria marcar um horário para…”", "“Desculpa, pode repetir?”", "“Vou confirmar e te retorno.”"],
    skills: ["semensaio", "dicotomia", "ancora"]
  },
  {
    id: "observado", title: "Comer, escrever ou trabalhar sendo visto", hint: "A sensação de que todo mundo está reparando em você.",
    steps: [
      "Note o pensamento “estão me olhando”. Só dê nome a ele, sem brigar.",
      "Leve a atenção para a tarefa: o gosto da comida, a letra, a tecla.",
      "Solte os ombros e siga no seu ritmo."
    ],
    phrases: ["Diga para si: “lá vem o pensamento de que estão reparando”.", "Lembre: a maioria das pessoas está pensando nela mesma."],
    skills: ["rotular", "foco", "varredura"]
  },
  {
    id: "corpo", title: "Ficar vermelho, tremer ou suar", hint: "O corpo aparece e dá medo de que percebam.",
    steps: [
      "Deixe a sensação estar ali: lutar para esconder costuma deixá-la mais forte.",
      "Respire devagar, soltando o ar por mais tempo do que puxou.",
      "Volte para o que estava fazendo. A onda sobe e depois desce."
    ],
    phrases: ["“Posso sentir isso e continuar.”", "Se quiser, diga com leveza: “nossa, esquentei aqui”.", "Por fora, quase sempre aparece bem menos do que parece por dentro."],
    skills: ["onda", "ancora", "compaixao"]
  },
  {
    id: "pedir", title: "Pedir algo, reclamar ou dizer não", hint: "Loja, restaurante, trabalho, amigos.",
    steps: [
      "Diga o pedido em uma frase, sem muitas desculpas antes.",
      "Se a resposta for não, agradeça e pronto: você fez a sua parte.",
      "Para dizer não, um motivo curto basta. Não precisa justificar tudo."
    ],
    phrases: ["“Pode trocar, por favor? Veio diferente do que pedi.”", "“Hoje não vou conseguir, mas valeu pelo convite.”", "“Você pode me ajudar com uma coisa?”"],
    skills: ["dicotomia", "experimento", "inventario"]
  },
  {
    id: "mensagem", title: "Mensagem sem resposta ou redes sociais", hint: "Visualizou e não respondeu; postou e quase ninguém viu.",
    steps: [
      "Separe o fato da história: o fato é só “ainda não respondeu”.",
      "Pense em três outros motivos: correria, esqueceu, está sem bateria.",
      "Faça outra coisa por um tempo antes de checar de novo."
    ],
    phrases: ["“Pode ser só a correria do dia.”", "Depois de um tempo, se precisar: “Oi, conseguiu ver minha mensagem?”"],
    skills: ["rotular", "experimento", "dicotomia"]
  },
  {
    id: "compromisso", title: "Antes de um compromisso que dá medo", hint: "Entrevista, encontro, primeiro dia, festa.",
    steps: [
      "Separe o que depende de você (horário, roupa, uma frase) do que não depende.",
      "Dê uma nota de 0 a 100 para o medo de dar errado. Anote.",
      "Depois, compare a nota com o que aconteceu de verdade."
    ],
    phrases: ["“Posso sentir medo e ir mesmo assim.”", "“Se der branco, eu digo: um segundo, perdi a ideia.”"],
    skills: ["dicotomia", "previsao", "premeditatio"]
  },
  {
    id: "show", title: "Show, festa ou evento", hint: "Difícil relaxar, dançar ou levantar os braços com gente em volta.",
    steps: [
      "Note o pensamento “estão reparando em mim” e dê nome a ele, sem brigar.",
      "Leve a atenção para a música: a batida, a letra, o som do lugar.",
      "Deixe o corpo fazer um movimento pequeno junto: o pé, a cabeça, um braço."
    ],
    phrases: ["“Vim aqui para ouvir a música, não para ser avaliado.”", "Quase todo mundo está olhando para o palco ou para os amigos.", "Pode começar pequeno. Mexer o pé já conta."],
    skills: ["rotular", "foco", "imperfeicao"]
  },
  {
    id: "academia", title: "Treinar com gente por perto", hint: "Academia, quadra, parque: a sensação de estar sendo avaliado.",
    steps: [
      "Antes do exercício, uma respiração lenta e os ombros soltos.",
      "Coloque a atenção no exercício: conte as repetições, sinta o músculo trabalhando.",
      "Se a mente for para “como estou parecendo?”, volte para a próxima repetição."
    ],
    phrases: ["“Cada um aqui está pensando no próprio treino.”", "Pode usar o espelho para a técnica. Só não precisa usar para se vigiar.", "O celular pode ficar no bolso entre as séries. A sensação de ser visto sobe e depois desce sozinha."],
    skills: ["foco", "ancora", "rotular"]
  },
  {
    id: "andar", title: "Andar num lugar cheio", hint: "Shopping, calçada, estação: gente passando e você pensando em onde olhar.",
    steps: [
      "Dê nome: “estou vigiando meu olhar”. Não precisa resolver isso.",
      "Deixe o olhar ir para coisas e pessoas, sem regra: uma vitrine, uma placa, alguém passando.",
      "Siga no seu ritmo, sentindo os pés no chão."
    ],
    phrases: ["Não existe jeito certo de olhar.", "Se alguém notar seu olhar, é só um momento. Siga andando."],
    skills: ["cronista", "rotular", "foco"]
  }
];
