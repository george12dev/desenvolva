/**
 * Biblioteca: 6 textos de 1 a 2 minutos (rascunho para George revisar).
 * Aparecem como "Entender por quê" nas experiências e no Apoio, e em Você › Biblioteca.
 * Explicam sem prometer cura e sem diagnosticar.
 */
export interface Reading {
  key: string;
  title: string;
  duration: string;
  paragraphs: readonly string[];
  /** Experiências que este texto ajuda a entender. */
  experiences: readonly string[];
}

export const READINGS: readonly Reading[] = [
  {
    key: 'efeito-holofote',
    title: 'Os outros reparam menos do que parece',
    duration: '1 min de leitura',
    paragraphs: [
      'Quando a gente se sente exposto, parece que existe um holofote em cima de nós. Cada gesto, cada palavra, cada detalhe da roupa parece visível para todo mundo.',
      'Pesquisas de psicologia social chamam isso de efeito holofote: as pessoas costumam achar que os outros reparam nelas bem mais do que de fato reparam. Cada um está ocupado com a própria vida, os próprios pensamentos e o próprio holofote.',
      'Isso não quer dizer que ninguém nunca repara em nada. Quer dizer que o tamanho do holofote costuma ser menor do que a sensação diz. A melhor forma de conferir não é pensar sobre isso, e sim viver a situação e ver o que acontece.',
    ],
    experiences: ['sentar-no-meio', 'usar-o-que-gosta', 'dancar-um-pouco', 'sair-sem-conferir'],
  },
  {
    key: 'atencao-para-fora',
    title: 'Quando a atenção vira para dentro',
    duration: '2 min de leitura',
    paragraphs: [
      'Em situações sociais, a atenção pode se virar para dentro: como estou parecendo, o que estou fazendo com as mãos, se a voz saiu estranha. É como tentar dirigir olhando para o próprio painel.',
      'Esse automonitoramento tem um custo. Ele ocupa a cabeça, deixa a pessoa mais travada e tira a atenção justamente do que acontece em volta, inclusive dos sinais de que está tudo bem.',
      'A proposta aqui não é se vigiar para parar de se vigiar. É devolver a atenção ao mundo: ao som, ao lugar, ao que a outra pessoa está dizendo. Quando a atenção voltar para dentro, e ela vai voltar, é só trazer de novo, sem bronca.',
      'Não existe jeito certo de fazer isso. Cada vez que você repara em algo do lado de fora, já é o exercício.',
    ],
    experiences: ['reparar-tres-sons', 'olhar-passear', 'interesse-no-outro', 'pedir-sem-ensaiar'],
  },
  {
    key: 'previsao-e-realidade',
    title: 'O que você prevê e o que acontece',
    duration: '1 min de leitura',
    paragraphs: [
      'Antes de uma situação difícil, a cabeça costuma prever o pior: vão rir, vou travar, vai ficar um silêncio horrível. A previsão parece um fato.',
      'Por isso as experiências do Desenvolva têm o "antes, se quiser": anotar o que você acha que vai acontecer. Depois, você compara com o que de fato aconteceu.',
      'Às vezes a previsão acerta em parte. Muitas vezes, erra para pior. Em qualquer caso, quem decide é a experiência, não a previsão. Cada vez que você confere, a próxima previsão tende a ficar um pouco mais realista.',
    ],
    experiences: ['falar-uma-vez', 'opiniao-diferente', 'aceitar-convite', 'pergunta-simples'],
  },
  {
    key: 'gentileza-consigo',
    title: 'Ser gentil com você não é se acomodar',
    duration: '2 min de leitura',
    paragraphs: [
      'Muita gente acha que se cobrar duro é o que faz a pessoa melhorar. Que, se parar de se criticar, vai se acomodar.',
      'Estudos sobre autocompaixão apontam outra direção: tratar os próprios erros com o mesmo respeito que daríamos a um amigo tende a facilitar tentar de novo, e não o contrário. A bronca constante costuma gerar mais medo de errar, e o medo de errar leva a evitar.',
      'Ser gentil com você não é fingir que está tudo ótimo. É reconhecer o que foi difícil, lembrar que errar faz parte de qualquer pessoa, e seguir. Também é parar de medir o seu valor pela comparação com o recorte que os outros mostram.',
    ],
    experiences: [
      'falar-como-amigo',
      'receber-elogio',
      'tres-coisas-que-fiz',
      'descansar-sem-merecer',
      'errar-e-seguir',
      'deixar-imperfeito',
    ],
  },
  {
    key: 'agir-inseguro',
    title: 'Você não precisa se sentir confiante para agir',
    duration: '1 min de leitura',
    paragraphs: [
      'É comum esperar a confiança chegar para só então agir: quando eu me sentir pronto, eu falo, eu vou, eu mostro.',
      'Na prática, costuma funcionar ao contrário. A confiança vem depois de agir algumas vezes, não antes. Ela é construída com experiências, não com o sentimento certo.',
      'Por isso uma experiência conta quando você participa, mesmo inseguro, mesmo com o coração acelerado, mesmo pela metade. A insegurança pode ir junto. Ela não precisa sair do caminho para você seguir.',
    ],
    experiences: [
      'comecar-sem-estar-pronto',
      'pedir-ajuda',
      'mensagem-primeiro',
      'comentar-o-momento',
      'dizer-nao',
      'mostrar-algo-seu',
    ],
  },
  {
    key: 'o-que-depende-de-mim',
    title: 'O que depende de você',
    duration: '1 min de leitura',
    paragraphs: [
      'Os estoicos, filósofos da Grécia e de Roma antigas, começavam por uma divisão simples: há coisas que dependem de nós e coisas que não dependem.',
      'O que os outros pensam, se vão gostar, se vão responder bem: isso não depende de você. O que você faz, como trata as pessoas, se tenta de novo: isso depende.',
      'Quando a cabeça fica remoendo uma conversa, vale perguntar: o que, disso tudo, ainda está nas minhas mãos? Muitas vezes a resposta é pouca coisa, e tudo bem. Dá para cuidar dessa parte e soltar o resto.',
    ],
    experiences: [],
  },
];

export const findReading = (key: string) => READINGS.find((r) => r.key === key);

/** Texto que explica uma experiência, se houver. */
export const readingForExperience = (experienceKey: string) =>
  READINGS.find((r) => r.experiences.includes(experienceKey));
