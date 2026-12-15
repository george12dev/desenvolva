/* Bestiário: monstros são padrões de pensamento que se repetem, nunca pessoas.
   Vencer um monstro = registrar o pensamento, dar nome ao padrão e escrever uma visão alternativa
   ou uma ação feita mesmo assim (ou, se a situação nem aconteceu, o que percebeu). O XP vem do registro (com limite diário), nunca de sentir menos ansiedade.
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
  look: { body: string; dark: string; accent: string; feature: "lamp" | "antennae" | "orb" | "script" | "horns" | "shell" | "split" | "finger" | "mirror" | "tag" | "sieve" | "eraser" | "thermo" | "sack" };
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
  { id: "remoedor", drop: { name: "Concha em Espiral", desc: "Gira, gira e volta ao mesmo lugar. Agora fica guardada." }, name: "Remoedor", pattern: "Ruminação", regions: ["floresta"],
    desc: "Faz o mesmo assunto girar na cabeça sem parar: algo que passou ou algo que pode acontecer.",
    says: ["Por que eu fiz aquilo?", "Não consigo parar de pensar nisso."],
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
    look: { body: "#c4ccdb", dark: "#8792ab", accent: "#9fd8ff", feature: "mirror" } },
  { id: "rotulador", drop: { name: "Etiqueta Descolada", desc: "Um momento não define a pessoa inteira." }, name: "Rotulador", pattern: "Rotulação", regions: ["jardim"],
    desc: "Cola uma etiqueta em você inteiro a partir de um momento só.",
    says: ["Sou um esquisito.", "Sou um fracasso social."],
    question: "Isso descreve o que eu fiz, ou quem eu sou inteiro? Como eu descreveria só o fato?",
    look: { body: "#e7d3a1", dark: "#b39e6b", accent: "#d96b6b", feature: "tag" } },
  { id: "peneira", drop: { name: "Malha da Peneira", desc: "Agora deixa passar o resto da história também." }, name: "Peneira", pattern: "Filtro mental", regions: ["floresta", "vale"],
    desc: "Deixa passar só o detalhe ruim e joga fora todo o resto.",
    says: ["Foi tudo bem, mas gaguejei uma vez, então foi horrível.", "Só lembro da parte em que fiquei sem graça."],
    question: "O que mais aconteceu além desse detalhe? O que uma pessoa de fora lembraria?",
    look: { body: "#9fb8a0", dark: "#6b8a6c", accent: "#e7d3a1", feature: "sieve" } },
  { id: "apagador", drop: { name: "Borracha Gasta", desc: "Algumas coisas boas ficaram escritas." }, name: "Apagador", pattern: "Desqualificar o positivo", regions: ["jardim", "montanhas"],
    desc: "Apaga qualquer coisa boa: foi sorte, foi educação, não conta.",
    says: ["Só me elogiaram por educação.", "Deu certo, mas foi sorte."],
    question: "Se fosse com um amigo, eu também diria que foi sorte? O que eu fiz para isso dar certo?",
    look: { body: "#f2a7c3", dark: "#c2728f", accent: "#f7f1e3", feature: "eraser" } },
  { id: "termometro", drop: { name: "Bulbo Rachado", desc: "Sentir é real. Não é prova." }, name: "Termômetro", pattern: "Raciocínio emocional", regions: ["floresta", "montanhas"],
    desc: "Usa o que você sente como prova: se estou nervoso, é porque está dando errado.",
    says: ["Estou com vergonha, então fiz papel de bobo.", "Sinto que estão me julgando, então estão."],
    question: "O que eu sinto é prova do que aconteceu? Que fatos eu tenho além da sensação?",
    look: { body: "#e9ecf5", dark: "#aab4c8", accent: "#d96b6b", feature: "thermo" } },
  { id: "culpa", drop: { name: "Saco Vazio", desc: "Nem tudo era seu para carregar." }, name: "Carregador de Culpa", pattern: "Personalização", regions: ["vale", "templo"],
    desc: "Toma para si a culpa por tudo: o silêncio, a cara feia, o clima da sala.",
    says: ["Ele está de mau humor por minha causa.", "A conversa acabou porque eu sou chato."],
    question: "Quantas outras causas existem para isso? Qual parte realmente depende de mim?",
    look: { body: "#a08a78", dark: "#6e5a4c", accent: "#e7c67e", feature: "sack" } }
];
export const MONSTER_BY_ID: Record<string, Monster> = Object.fromEntries(MONSTERS.map(m => [m.id, m]));

/** Palavras que costumam aparecer quando cada monstro fala. Sem acento e em minúsculas; "*" no fim = começo de palavra (brav* pega brava, bravo).
    Servem só para SUGERIR (nunca obrigar) um monstro a partir do que a pessoa escreveu. */
const MONSTER_KEYS: Record<string, string[]> = {
  holofote: ["todo mundo viu", "todos viram", "todo mundo percebeu", "olhando", "reparou", "repararam", "perceberam", "vai perceber", "vao perceber", "vao reparar", "notaram", "vermelho", "me olhar", "olhar pra mim", "olhando pra mim", "me observ*", "observando"],
  leitor: ["achou que", "acha que", "pensou que", "pensa que", "achando", "nao gosta de mim", "nao gostou", "esta brav*", "ta brav*", "entediad*", "julgando"],
  vidente: ["e se", "vai dar errado", "vai ser um", "nunca mais", "vou travar", "vou perder", "o pior", "desastre", "vou ser demitid*", "vai acabar"],
  ensaiador: ["decorar", "ensaiar", "ensaiando", "preparar", "o que vou dizer", "o que eu vou falar", "roteiro"],
  critico: ["idiota", "ridicul*", "burro", "burra", "estrago*", "sou pessimo", "sou pessima", "incompetente", "nao sirvo"],
  remoedor: ["por que eu", "porque eu fiz", "nao paro de pensar", "nao consigo parar", "a noite toda", "pensando nisso", "fico pensando", "nao sai da cabeca"],
  tudo: ["perfeito", "perfeita", "tudo ou nada", "foi um fracasso", "nada deu certo", "tudo errado"],
  deveria: ["deveria", "tenho que", "tinha que", "nao posso", "preciso ser", "era para eu", "era pra eu"],
  comparador: ["menos eu", "mais que eu", "melhor que eu", "os outros conseguem", "todo mundo consegue", "todo mundo tem"],
  rotulador: ["sou um", "sou uma", "eu sou estranh*", "sou fracass*", "sou chat*", "sou esquisit*"],
  peneira: ["so lembro", "mas gaguejei", "so a parte", "mas errei", "mesmo assim foi horrivel"],
  apagador: ["foi sorte", "por educacao", "nao conta", "qualquer um faria", "nao foi nada demais"],
  termometro: ["sinto que", "estou sentindo", "me sinto", "to sentindo", "com vergonha entao", "sinto vergonha"],
  culpa: ["culpa minha", "minha culpa", "por minha causa", "por causa de mim", "eu que causei", "fiz algo errado"]
};
const plain = (t: string) => ` ${t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ")} `;

/** Até `max` monstros que parecem com o texto, do mais provável ao menos. Lista vazia se nada encaixa:
    aí a pessoa registra sem monstro, ou abre a lista toda se quiser. */
export function suggestMonsters(text: string, max = 3): Monster[] {
  const t = plain(text);
  if (t.trim().length < 3) return [];
  return MONSTERS
    .map((m, i) => ({ m, i, n: (MONSTER_KEYS[m.id] ?? []).filter(k => t.includes(k.endsWith("*") ? ` ${k.slice(0, -1)}` : ` ${k} `)).length }))
    .filter(x => x.n > 0)
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, max)
    .map(x => x.m);
}

export interface ThoughtRecord { id: string; ts: number; monsterId: string; thought: string; response: string; kind: "visao" | "acao" | "nada" }

/** Bestiário: conhecido, quantas vezes e a resposta da carta. Sem gráfico de frequência. */
export function bestiary(rpg: { thoughts: ThoughtRecord[]; cards: Record<string, string> }) {
  return MONSTERS.map(m => {
    const recs = rpg.thoughts.filter(t => t.monsterId === m.id).sort((a, b) => b.ts - a.ts);
    const card = recs.find(r => r.id === rpg.cards[m.id]) ?? null;
    return { monster: m, known: recs.length > 0, records: recs, card };
  });
}

/** Depois de concluir algo, o app pergunta se algum monstro apareceu.
    Cada tipo de conclusão tem os padrões mais prováveis para aquela situação. */
export type MonsterAskCtx = "social" | "casa" | "experimento" | "pausa" | "chefe";
const ASK_BASE: Record<MonsterAskCtx, string[]> = {
  social: ["holofote", "leitor", "vidente"],
  casa: ["critico", "deveria", "remoedor"],
  experimento: ["vidente", "leitor", "ensaiador"],
  pausa: ["remoedor", "critico", "termometro"],
  chefe: ["vidente", "holofote", "tudo"]
};
const ASK_RECENT_MS = 30 * 864e5;

/** Até 3 monstros para a pergunta. Se a pessoa nomeou outro monstro nos últimos 30 dias,
    o mais recente entra no lugar do último da lista: os padrões dela aparecem primeiro. */
export function monstersToAsk(ctx: MonsterAskCtx, thoughts: ThoughtRecord[], now = Date.now()): Monster[] {
  const ids = [...ASK_BASE[ctx]];
  const recent = [...thoughts].filter(t => now - t.ts < ASK_RECENT_MS && MONSTER_BY_ID[t.monsterId]).sort((a, b) => b.ts - a.ts)[0];
  if (recent && !ids.includes(recent.monsterId)) ids[ids.length - 1] = recent.monsterId;
  return ids.map(id => MONSTER_BY_ID[id]);
}
