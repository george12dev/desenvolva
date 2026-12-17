import type { Level, Pillar } from '@desenvolva/core';

/**
 * Catálogo de experiências (rascunho para George revisar). 8 por pilar.
 * O `key` nunca muda depois de publicado: o banco guarda só ele.
 * Tom: convite, nunca regra. Nada de "faça certo" nem de conferir o próprio desempenho.
 */
export interface Experience {
  key: string;
  title: string;
  pillar: Pillar;
  level: Level;
  /** Quanto tempo leva, em texto curto. */
  duration: string;
  /** Onde ou quando dá para tentar. */
  where: string;
  /** Para que serve, numa frase. */
  purpose: string;
  /** Como fazer: até 3 passos curtos. */
  steps: readonly string[];
  /** Frase curta para levar na cabeça durante. */
  cue: string;
  /** Objetivos do onboarding que esta experiência ajuda. */
  goals: readonly string[];
}

export const EXPERIENCES: readonly Experience[] = [
  // Liberdade para ser você
  {
    key: 'reparar-tres-sons',
    title: 'Reparar em três sons',
    pillar: 'liberdade',
    level: 'leve',
    duration: '1 minuto',
    where: 'fila, mercado, ônibus, academia',
    purpose: 'Tirar a atenção de você e devolver para o lugar onde você está.',
    steps: [
      'Onde estiver, pare de se ajeitar por um instante.',
      'Repare em três sons, perto ou longe.',
      'Volte ao que estava fazendo. Não precisa conferir se fez certo.',
    ],
    cue: 'Três sons, e sigo.',
    goals: ['menos-auto-observacao'],
  },
  {
    key: 'olhar-passear',
    title: 'Deixar o olhar passear',
    pillar: 'liberdade',
    level: 'leve',
    duration: '2 minutos',
    where: 'rua, corredor, transporte',
    purpose: 'Olhar o que te interessa em vez de controlar para onde você olha.',
    steps: [
      'Caminhe olhando o que chamar sua atenção: vitrines, árvores, placas.',
      'Se cruzar o olhar com alguém, tudo bem. Siga olhando o que estava olhando.',
      'Não existe jeito certo de olhar.',
    ],
    cue: 'Olho o que me interessa.',
    goals: ['menos-auto-observacao', 'menos-opiniao-alheia'],
  },
  {
    key: 'pedir-sem-ensaiar',
    title: 'Pedir algo sem ensaiar',
    pillar: 'liberdade',
    level: 'leve',
    duration: '1 minuto',
    where: 'padaria, lanchonete, balcão',
    purpose: 'Falar sem preparar a frase antes, do jeito que sair.',
    steps: [
      'Chegue ao balcão sem repetir o pedido na cabeça.',
      'Fale do jeito que sair.',
      'Se precisar repetir ou corrigir, é só repetir. Acontece com todo mundo.',
    ],
    cue: 'Falo do jeito que sair.',
    goals: ['menos-opiniao-alheia', 'mais-espontaneidade'],
  },
  {
    key: 'interesse-no-outro',
    title: 'Prestar atenção no outro',
    pillar: 'liberdade',
    level: 'medio',
    duration: '5 minutos',
    where: 'conversa, almoço, reunião',
    purpose: 'Trocar o "como estou parecendo" pelo interesse no que a pessoa diz.',
    steps: [
      'Numa conversa, repare no que a outra pessoa está contando.',
      'Faça uma pergunta sobre isso.',
      'Se a atenção voltar para você, volte para ela, sem bronca.',
    ],
    cue: 'A atenção vai para a pessoa.',
    goals: ['menos-auto-observacao', 'conversar-facil'],
  },
  {
    key: 'sair-sem-conferir',
    title: 'Sair sem conferir no espelho',
    pillar: 'liberdade',
    level: 'medio',
    duration: 'um dia',
    where: 'antes de sair de casa, banheiro do trabalho',
    purpose: 'Largar uma checagem de aparência por um dia.',
    steps: [
      'Arrume-se normalmente, uma vez.',
      'Depois, passe pelo espelho sem parar para conferir.',
      'Se der vontade de checar, tudo bem. Siga o que estava fazendo.',
    ],
    cue: 'Já me arrumei. Agora é viver.',
    goals: ['menos-auto-observacao', 'menos-opiniao-alheia'],
  },
  {
    key: 'sentar-no-meio',
    title: 'Sentar no meio',
    pillar: 'liberdade',
    level: 'medio',
    duration: '10 minutos',
    where: 'café, aula, sala de espera',
    purpose: 'Ocupar um lugar visível em vez do canto.',
    steps: [
      'Escolha um lugar no meio, e não no canto ou no fundo.',
      'Fique o tempo que ficaria normalmente.',
      'Faça o que ia fazer: ler, comer, esperar.',
    ],
    cue: 'Posso ocupar espaço.',
    goals: ['menos-opiniao-alheia'],
  },
  {
    key: 'dancar-um-pouco',
    title: 'Dançar um pouco',
    pillar: 'liberdade',
    level: 'ousado',
    duration: 'uma música',
    where: 'festa, casamento, cozinha com alguém',
    purpose: 'Mexer o corpo sem esperar ficar à vontade primeiro.',
    steps: [
      'Quando tocar uma música que você gosta, mexa-se um pouco: ombro, pé, cabeça.',
      'Fique pelo menos até o refrão.',
      'Não precisa dançar bem. Participar já é a experiência.',
    ],
    cue: 'Participar, não acertar.',
    goals: ['menos-opiniao-alheia', 'mais-espontaneidade'],
  },
  {
    key: 'usar-o-que-gosta',
    title: 'Usar algo que você gosta e evita',
    pillar: 'liberdade',
    level: 'ousado',
    duration: 'um dia',
    where: 'trabalho, faculdade, um passeio',
    purpose: 'Escolher pelo seu gosto e não pelo medo de chamar atenção.',
    steps: [
      'Escolha uma peça que você gosta mas costuma deixar no armário.',
      'Use num dia comum.',
      'Siga o dia normalmente.',
    ],
    cue: 'Escolhi pelo meu gosto.',
    goals: ['menos-opiniao-alheia', 'gostar-de-mim'],
  },

  // Confiança e espontaneidade
  {
    key: 'pergunta-simples',
    title: 'Fazer uma pergunta simples a um desconhecido',
    pillar: 'confianca',
    level: 'leve',
    duration: '1 minuto',
    where: 'rua, loja, estação',
    purpose: 'Falar com alguém que você não conhece, num momento sem risco.',
    steps: [
      'Pergunte algo simples: as horas, onde fica algo, se o ônibus passa ali.',
      'Agradeça e siga.',
      'Não precisa puxar mais assunto.',
    ],
    cue: 'Uma pergunta e pronto.',
    goals: ['conversar-facil', 'agir-inseguro'],
  },
  {
    key: 'comentar-o-momento',
    title: 'Comentar algo do momento',
    pillar: 'confianca',
    level: 'leve',
    duration: '1 minuto',
    where: 'fila, elevador, academia',
    purpose: 'Puxar assunto sem preparar nada.',
    steps: [
      'Comente algo que vocês dois estão vendo: o tempo, a fila, a música.',
      'Se a pessoa responder pouco, tudo bem. Você fez a sua parte.',
    ],
    cue: 'Comento o que está na frente.',
    goals: ['conversar-facil', 'mais-espontaneidade'],
  },
  {
    key: 'mensagem-primeiro',
    title: 'Mandar mensagem primeiro',
    pillar: 'confianca',
    level: 'leve',
    duration: '2 minutos',
    where: 'alguém que você gosta e com quem não fala há tempo',
    purpose: 'Dar o primeiro passo sem esperar o outro.',
    steps: [
      'Escolha alguém e mande uma mensagem curta, sem motivo especial.',
      'Envie sem reescrever muitas vezes.',
      'Deixe o celular de lado depois de enviar.',
    ],
    cue: 'Mando e deixo ir.',
    goals: ['conversar-facil', 'mais-confianca'],
  },
  {
    key: 'falar-uma-vez',
    title: 'Falar uma vez na reunião',
    pillar: 'confianca',
    level: 'medio',
    duration: '1 minuto',
    where: 'reunião, aula, grupo de amigos',
    purpose: 'Participar com a sua voz, mesmo que pouco.',
    steps: [
      'Antes de acabar, diga uma coisa: uma pergunta, uma concordância, uma ideia.',
      'Pode ser curta e imperfeita.',
      'Depois, não precisa analisar como soou.',
    ],
    cue: 'Uma fala já conta.',
    goals: ['mais-confianca', 'conversar-facil', 'agir-inseguro'],
  },
  {
    key: 'aceitar-convite',
    title: 'Aceitar um convite que você recusaria',
    pillar: 'confianca',
    level: 'medio',
    duration: 'varia',
    where: 'convite de colega, amigo ou família',
    purpose: 'Ir mesmo sem vontade total, e ver o que acontece.',
    steps: [
      'Na próxima vez que te chamarem para algo pequeno, diga sim.',
      'Se quiser, combine consigo um horário para ir embora.',
      'Vá e fique um pouco, mesmo sem estar 100% à vontade.',
    ],
    cue: 'Vou e vejo como é.',
    goals: ['mais-espontaneidade', 'agir-inseguro'],
  },
  {
    key: 'opiniao-diferente',
    title: 'Dar sua opinião mesmo diferente',
    pillar: 'confianca',
    level: 'medio',
    duration: '1 minuto',
    where: 'conversa com amigos, grupo, trabalho',
    purpose: 'Dizer o que você pensa sem precisar que concordem.',
    steps: [
      'Quando discordar de algo leve (filme, comida, plano), diga o que você acha.',
      'Uma frase simples basta: "eu vejo diferente".',
      'Não precisa convencer ninguém.',
    ],
    cue: 'Posso pensar diferente.',
    goals: ['mais-confianca', 'menos-opiniao-alheia'],
  },
  {
    key: 'pedir-ajuda',
    title: 'Pedir uma ajuda pequena',
    pillar: 'confianca',
    level: 'medio',
    duration: '2 minutos',
    where: 'trabalho, casa, loja',
    purpose: 'Pedir sem se justificar demais.',
    steps: [
      'Peça algo pequeno: uma explicação, uma opinião, uma mão.',
      'Peça uma vez, sem se explicar demais.',
      'Aceite a resposta, seja sim ou não.',
    ],
    cue: 'Pedir é normal.',
    goals: ['agir-inseguro', 'mais-confianca'],
  },
  {
    key: 'comecar-sem-estar-pronto',
    title: 'Começar antes de se sentir pronto',
    pillar: 'confianca',
    level: 'ousado',
    duration: '5 minutos',
    where: 'algo que você vem adiando',
    purpose: 'Agir com a insegurança junto, em vez de esperar ela passar.',
    steps: [
      'Escolha algo que você vem adiando por não se sentir pronto.',
      'Faça só os primeiros 5 minutos.',
      'A insegurança pode vir junto. Ela não precisa sair para você agir.',
    ],
    cue: 'Inseguro e fazendo.',
    goals: ['agir-inseguro', 'mais-confianca', 'mais-espontaneidade'],
  },

  // Relação consigo mesmo
  {
    key: 'falar-como-amigo',
    title: 'Falar com você como falaria com um amigo',
    pillar: 'relacao',
    level: 'leve',
    duration: '2 minutos',
    where: 'depois de um erro ou de um dia ruim',
    purpose: 'Trocar a bronca por um tom mais justo com você.',
    steps: [
      'Pense no que você diria a um amigo na mesma situação.',
      'Diga isso para você, em pensamento ou por escrito.',
      'Não precisa acreditar totalmente. Só experimente o tom.',
    ],
    cue: 'O que eu diria a um amigo?',
    goals: ['menos-autocobranca', 'gostar-de-mim'],
  },
  {
    key: 'receber-elogio',
    title: 'Receber um elogio sem diminuir',
    pillar: 'relacao',
    level: 'leve',
    duration: '1 minuto',
    where: 'na hora em que alguém te elogiar',
    purpose: 'Deixar o elogio chegar em vez de devolver na hora.',
    steps: [
      'Quando receber um elogio, responda só "obrigado".',
      'Segure a vontade de explicar ou diminuir.',
    ],
    cue: 'Só um obrigado.',
    goals: ['gostar-de-mim'],
  },
  {
    key: 'tres-coisas-que-fiz',
    title: 'Lembrar três coisas que você fez hoje',
    pillar: 'relacao',
    level: 'leve',
    duration: '2 minutos',
    where: 'fim do dia',
    purpose: 'Ver o que você fez, e não só o que faltou.',
    steps: [
      'Antes de dormir, lembre três coisas que você fez hoje, de qualquer tamanho.',
      'Conte as pequenas também: levantar, responder alguém, comer bem.',
      'Não precisa escrever nem dar nota.',
    ],
    cue: 'O que eu fiz conta.',
    goals: ['gostar-de-mim', 'menos-autocobranca'],
  },
  {
    key: 'deixar-imperfeito',
    title: 'Deixar algo imperfeito de propósito',
    pillar: 'relacao',
    level: 'medio',
    duration: '5 minutos',
    where: 'mensagem, tarefa, arrumação',
    purpose: 'Entregar no "bom o bastante" e ver que o mundo segue.',
    steps: [
      'Escolha algo de baixo risco: uma mensagem, um e-mail simples, uma arrumação.',
      'Entregue sem a última revisão.',
      'Siga para a próxima coisa.',
    ],
    cue: 'Bom o bastante.',
    goals: ['menos-autocobranca', 'agir-inseguro'],
  },
  {
    key: 'errar-e-seguir',
    title: 'Errar e seguir sem se desculpar demais',
    pillar: 'relacao',
    level: 'medio',
    duration: '1 minuto',
    where: 'trabalho, conversa, casa',
    purpose: 'Tratar um erro pequeno como pequeno.',
    steps: [
      'Quando errar em algo pequeno, reconheça uma vez: "errei, já ajeito".',
      'Corrija e siga.',
      'Não precisa voltar ao assunto.',
    ],
    cue: 'Errei, ajeito, sigo.',
    goals: ['menos-autocobranca'],
  },
  {
    key: 'descansar-sem-merecer',
    title: 'Descansar sem ter que merecer',
    pillar: 'relacao',
    level: 'medio',
    duration: '15 minutos',
    where: 'folga, intervalo, fim de tarde',
    purpose: 'Descansar antes de terminar tudo.',
    steps: [
      'Separe 15 minutos para algo que você gosta, sem ter terminado tudo.',
      'Se vier a voz do "deveria estar fazendo algo", deixe ela falar e continue.',
      'Volte às tarefas depois, se quiser.',
    ],
    cue: 'Descanso também conta.',
    goals: ['menos-autocobranca', 'gostar-de-mim'],
  },
  {
    key: 'dizer-nao',
    title: 'Dizer não a um pedido pequeno',
    pillar: 'relacao',
    level: 'ousado',
    duration: '1 minuto',
    where: 'trabalho, amigos, família',
    purpose: 'Respeitar o seu limite sem precisar de desculpa.',
    steps: [
      'Quando não puder ou não quiser, diga não de forma simples.',
      'Uma frase basta: "dessa vez não vou conseguir".',
      'Não precisa inventar motivo.',
    ],
    cue: 'Um não simples.',
    goals: ['gostar-de-mim', 'agir-inseguro'],
  },
  {
    key: 'mostrar-algo-seu',
    title: 'Mostrar algo que você fez',
    pillar: 'relacao',
    level: 'ousado',
    duration: '2 minutos',
    where: 'amigo, grupo, rede social',
    purpose: 'Deixar ver algo seu sem pedir desculpa antes.',
    steps: [
      'Escolha algo que você fez: um prato, um desenho, um texto, uma foto.',
      'Mostre para alguém sem pedir desculpa antes.',
      'A experiência é mostrar. A reação é da outra pessoa.',
    ],
    cue: 'Mostrar já é a experiência.',
    goals: ['gostar-de-mim', 'mais-confianca'],
  },
];

export function findExperience(key: string): Experience | undefined {
  return EXPERIENCES.find((e) => e.key === key);
}
