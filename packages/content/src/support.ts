/**
 * Apoio: momentos difíceis e ferramentas de 1 a 2 minutos (rascunho para George revisar).
 * Os `key` nunca mudam depois de publicados. Tom de convite; nada de "faça certo".
 */
export interface Tool {
  key: string;
  title: string;
  duration: string;
  /** Até 4 passos curtos. */
  steps: readonly string[];
  /** Frase que fecha a ferramenta, sem cobrar resultado. */
  closing: string;
}

export interface Moment {
  key: string;
  label: string;
  /** 1 ou 2 ferramentas; "Ver outra" alterna entre elas. */
  tools: readonly string[];
  /** Texto da biblioteca que ajuda a entender o momento. */
  read: string;
}

export const TOOLS: readonly Tool[] = [
  {
    key: 'cinco-coisas',
    title: 'Cinco coisas à sua volta',
    duration: '1 minuto',
    steps: [
      'Repare em cinco coisas que dá para ver: cores, formas, objetos.',
      'Depois, em três sons.',
      'Depois, em uma coisa que você está tocando: a roupa, o chão, a cadeira.',
    ],
    closing: 'A atenção pode voltar para dentro. Quando voltar, é só trazer de novo para fora.',
  },
  {
    key: 'curiosidade-pelo-lugar',
    title: 'Curiosidade pelo lugar',
    duration: '1 minuto',
    steps: [
      'Escolha uma coisa do lugar que você ainda não tinha reparado.',
      'Olhe para ela como se fosse a primeira vez: detalhes, cor, como foi feita.',
      'Se alguém passar, tudo bem. Siga olhando o que te interessa.',
    ],
    closing: 'Você não precisa sumir. Só estar no lugar.',
  },
  {
    key: 'cada-um-na-sua',
    title: 'Cada um na sua',
    duration: '1 minuto',
    steps: [
      'Olhe em volta e repare no que as pessoas estão fazendo.',
      'Note quantas estão no celular, conversando, pensando nas próprias coisas.',
      'Lembre: você também quase não repara nos outros.',
    ],
    closing: 'A maior parte das pessoas está ocupada com a própria vida.',
  },
  {
    key: 'outras-explicacoes',
    title: 'Três outras explicações',
    duration: '2 minutos',
    steps: [
      'Escreva ou pense no que você acha que a pessoa pensou de você.',
      'Agora, três outras explicações possíveis para o que aconteceu.',
      'Repare: você não tem como saber qual é a certa. Nem precisa.',
    ],
    closing: 'Um pensamento não é um fato. É só um dos jeitos de ver.',
  },
  {
    key: 'deixar-passar',
    title: 'Deixar o pensamento passar',
    duration: '2 minutos',
    steps: [
      'Dê um nome ao que está passando na cabeça: "lá vem o replay da conversa".',
      'Não precisa discutir com ele nem resolver nada agora.',
      'Escolha uma coisa pequena para fazer com as mãos: arrumar, lavar, caminhar.',
    ],
    closing: 'O pensamento pode continuar ali. Você segue com o seu dia.',
  },
  {
    key: 'comparar-com-voce',
    title: 'Comparar com você mesmo',
    duration: '1 minuto',
    steps: [
      'Repare que você está vendo o melhor recorte da vida do outro.',
      'Pense em uma coisa que você faz hoje e não fazia há um ano.',
      'Volte para o que está na sua frente agora.',
    ],
    closing: 'A comparação justa é com quem você era, não com quem os outros parecem ser.',
  },
  {
    key: 'primeira-frase',
    title: 'Só a primeira frase',
    duration: '1 minuto',
    steps: [
      'Escolha uma frase simples sobre o momento: "que fila, hein?", "você sabe se aqui é a entrada?".',
      'Não planeje a conversa inteira. Só a primeira frase.',
      'Diga, e veja o que vem. Se não vier nada, tudo bem.',
    ],
    closing: 'Puxar conversa é só abrir uma porta. A outra pessoa decide se entra.',
  },
  {
    key: 'tres-coisas-reais',
    title: 'Três coisas reais sobre você',
    duration: '2 minutos',
    steps: [
      'Lembre três coisas que você fez ou que são verdade sobre você, de qualquer tamanho.',
      'Exemplos: "ajudei um amigo", "aprendi algo difícil", "cuido de quem eu gosto".',
      'Não precisa sentir orgulho agora. Só reconhecer que aconteceu.',
    ],
    closing: 'O seu valor não depende de como você se sente neste minuto.',
  },
  {
    key: 'como-amigo',
    title: 'Falar como com um amigo',
    duration: '2 minutos',
    steps: [
      'Repare no que você está dizendo para você agora.',
      'Pense no que diria a um amigo na mesma situação.',
      'Diga isso para você, mesmo que pareça estranho.',
    ],
    closing: 'Ser justo com você também é responsabilidade.',
  },
  {
    key: 'bom-o-bastante',
    title: 'Bom o bastante por hoje',
    duration: '1 minuto',
    steps: [
      'Escolha uma coisa que você está cobrando de você agora.',
      'Pergunte: qual é a versão "bom o bastante" disso, hoje?',
      'Faça essa versão, ou descanse sem culpa.',
    ],
    closing: 'Feito com calma vale mais do que perfeito na cabeça.',
  },
];

export const MOMENTS: readonly Moment[] = [
  {
    key: 'me-observando',
    label: 'Estou me observando demais',
    tools: ['cinco-coisas', 'curiosidade-pelo-lugar'],
    read: 'atencao-para-fora',
  },
  {
    key: 'todos-olhando',
    label: 'Sinto que todos estão olhando',
    tools: ['cada-um-na-sua', 'cinco-coisas'],
    read: 'efeito-holofote',
  },
  {
    key: 'o-que-pensaram',
    label: 'Fico pensando no que pensaram',
    tools: ['outras-explicacoes', 'deixar-passar'],
    read: 'previsao-e-realidade',
  },
  {
    key: 'me-comparando',
    label: 'Estou me comparando',
    tools: ['comparar-com-voce'],
    read: 'gentileza-consigo',
  },
  {
    key: 'medo-de-puxar-conversa',
    label: 'Tenho medo de puxar conversa',
    tools: ['primeira-frase'],
    read: 'agir-inseguro',
  },
  {
    key: 'remoendo',
    label: 'Estou remoendo uma conversa',
    tools: ['deixar-passar', 'outras-explicacoes'],
    read: 'o-que-depende-de-mim',
  },
  {
    key: 'me-sinto-inferior',
    label: 'Me sinto inferior',
    tools: ['tres-coisas-reais', 'como-amigo'],
    read: 'gentileza-consigo',
  },
  {
    key: 'me-cobrando',
    label: 'Estou me cobrando demais',
    tools: ['bom-o-bastante', 'como-amigo'],
    read: 'gentileza-consigo',
  },
];

export const findTool = (key: string) => TOOLS.find((t) => t.key === key);
export const findMoment = (key: string) => MOMENTS.find((m) => m.key === key);
