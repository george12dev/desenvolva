/* Bestiário: monstros são padrões de pensamento que se repetem, nunca pessoas.
   Vencer um monstro = registrar o pensamento, dar nome ao padrão e escrever uma visão alternativa
   ou uma ação feita mesmo assim. O XP vem do registro (com limite diário), nunca de sentir menos ansiedade.
   A primeira vitória sobre cada monstro dá a carta dele, com a sua própria resposta. */

export interface Monster {
  id: string; name: string;
  /** Nome técnico do padrão, para quem quiser ler mais. */
  pattern: string;
  desc: string;
  /** Exemplos de como ele fala. */
  says: string[];
  /** Pergunta que ajuda a escrever outra visão. */
  question: string;
  regions: string[];
  /** Lembrança que cai sempre que você vence este monstro (aba Diversos da mochila). */
  drop: { name: string; desc: string };
  look: { body: string; dark: string; accent: string; feature: "lamp" | "antennae" | "orb" | "script" | "horns" | "shell" | "split" | "finger" | "mirror" };
}

export const MONSTERS: Monster[] = [
  { id: "holofote", drop: { name: "Lente do Holofote", desc: "Uma lente que já não ofusca tanto. Quase ninguém estava olhando." }, name: "Holofote", pattern: "Efeito holofote", regions: ["floresta", "horizonte"],
    desc: "Faz parecer que todo mundo está olhando e reparando em cada detalhe seu.",
    says: ["Todo mundo percebeu que eu fiquei vermelho.", "Estão todos olhando para mim."],
    question: "Quanto as pessoas costumam reparar nos outros de verdade? O que eu notaria se a situação fosse com outra pessoa?",
    look: { body: "#e7c67e", dark: "#b8933f", accent: "#fff3c4", feature: "lamp" } },
  { id: "leitor", drop: { name: "Antena do Leitor", desc: "Captava pensamentos que ninguém pensou." }, name: "Leitor de Mentes", pattern: "Leitura mental", regions: ["vale"],
    desc: "Garante que sabe o que os outros estão pensando de você, e quase sempre é algo ruim.",
    says: ["Ela achou minha pergunta idiota.", "Ele está entediado comigo."],
    question: "Que outras explicações existem para o que eu vi? Que fato concreto eu tenho?",
    look: { body: "#a08ce6", dark: "#6f5cb8", accent: "#f2d38a", feature: "antennae" } },
  { id: "vidente", drop: { name: "Caco de Bola de Cristal", desc: "A previsão não se cumpriu do jeito que ela disse." }, name: "Vidente do Desastre", pattern: "Catastrofização", regions: ["montanhas"],
    desc: "Prevê o pior final possível como se fosse certeza.",
    says: ["Vou travar e vai ser um vexame.", "Se eu errar, nunca mais vão me levar a sério."],
    question: "Qual é o final mais provável, não o pior? Se o pior acontecer, como eu lidaria?",
    look: { body: "#8f9bb8", dark: "#5f6a86", accent: "#9fd8ff", feature: "orb" } },
  { id: "ensaiador", drop: { name: "Roteiro Amassado", desc: "A conversa aconteceu sem seguir o roteiro." }, name: "Ensaiador", pattern: "Ensaio e antecipação", regions: ["vale", "horizonte"],
    desc: "Faz você repetir a fala na cabeça tantas vezes que a conversa real fica mais difícil.",
    says: ["Preciso decorar exatamente o que vou dizer.", "E se perguntarem algo que eu não preparei?"],
    question: "O que acontece quando eu falo sem roteiro? Qual é a menor preparação suficiente?",
    look: { body: "#f0a36b", dark: "#c27848", accent: "#f7f1e3", feature: "script" } },
  { id: "critico", drop: { name: "Chifre Lascado", desc: "Ficou menor depois que você respondeu com justiça." }, name: "Crítico Interno", pattern: "Autocrítica dura", regions: ["jardim"],
    desc: "Fala com você de um jeito que você nunca falaria com um amigo.",
    says: ["Você é ridículo.", "Sempre estraga tudo."],
    question: "O que eu diria a um amigo nesta situação? O que um juiz justo diria?",
    look: { body: "#d96b6b", dark: "#a64545", accent: "#ffd0b0", feature: "horns" } },
  { id: "remoedor", drop: { name: "Concha em Espiral", desc: "Gira, gira e volta ao mesmo lugar. Agora fica guardada." }, name: "Remoedor", pattern: "Ruminação pós-evento", regions: ["floresta"],
    desc: "Repassa a conversa de ontem em loop, procurando cada erro.",
    says: ["Por que eu falei aquilo?", "Fiquei pensando nisso a noite toda."],
    question: "Repassar isso está me ajudando a agir diferente, ou só girando? O que eu aprendi em uma frase?",
    look: { body: "#6cc4b0", dark: "#3f8f7e", accent: "#e7c67e", feature: "shell" } },
  { id: "tudo", drop: { name: "Ficha Preta e Branca", desc: "Dos dois lados existe um meio-termo cinza." }, name: "Tudo-ou-Nada", pattern: "Pensamento dicotômico", regions: ["montanhas", "templo"],
    desc: "Só aceita perfeito ou fracasso, sem nada no meio.",
    says: ["Se não foi perfeito, foi um desastre.", "Ou eu falo bem, ou nem falo."],
    question: "O que ficou no meio do caminho? Que parte deu certo, mesmo que pequena?",
    look: { body: "#2c2f3d", dark: "#15171f", accent: "#f2f2f2", feature: "split" } },
  { id: "deveria", drop: { name: "Lista de Regras Rasgada", desc: "Algumas regras eram só costume." }, name: "Deveria", pattern: "Regras rígidas", regions: ["templo"],
    desc: "Enche a sua cabeça de regras: eu deveria, eu tenho que, eu não posso.",
    says: ["Eu deveria ser mais interessante.", "Não posso demonstrar nervosismo."],
    question: "De onde vem essa regra? Como seria trocar “deveria” por “eu gostaria”?",
    look: { body: "#7aa2f7", dark: "#4c6fc0", accent: "#f2f2f2", feature: "finger" } },
  { id: "comparador", drop: { name: "Espelho Embaçado", desc: "Mostrava só o palco dos outros." }, name: "Comparador", pattern: "Comparação social", regions: ["jardim"],
    desc: "Mede você pela régua dos outros, sempre escolhendo o melhor momento deles.",
    says: ["Todo mundo conversa com facilidade, menos eu.", "Ele é muito mais seguro que eu."],
    question: "Estou comparando o meu bastidor com o palco do outro? Como eu estava há um mês?",
    look: { body: "#c4ccdb", dark: "#8792ab", accent: "#9fd8ff", feature: "mirror" } }
];
export const MONSTER_BY_ID: Record<string, Monster> = Object.fromEntries(MONSTERS.map(m => [m.id, m]));

export interface ThoughtRecord { id: string; ts: number; monsterId: string; thought: string; response: string; kind: "visao" | "acao" }

/** Bestiário: conhecido, quantas vezes e a resposta da carta. Sem gráfico de frequência. */
export function bestiary(rpg: { thoughts: ThoughtRecord[]; cards: Record<string, string> }) {
  return MONSTERS.map(m => {
    const recs = rpg.thoughts.filter(t => t.monsterId === m.id).sort((a, b) => b.ts - a.ts);
    const card = recs.find(r => r.id === rpg.cards[m.id]) ?? null;
    return { monster: m, known: recs.length > 0, records: recs, card };
  });
}
