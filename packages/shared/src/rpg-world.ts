/* Mundo: chefes (situações reais escolhidas por você) e mentores (cadeias de missões sem prazo).
   - Chefe: uma situação difícil com uma escada de 3 a 5 degraus menores. A "vida" do chefe são degraus, nunca sentimentos.
     Enfrentar um degrau = tentar e registrar o resultado (vira um experimento concluído no Laboratório).
     Vencer = enfrentar todos os degraus. Dá para tentar de novo quando quiser.
   - Mentor: uma missão de três tarefas em sequência, sem prazo, que termina num item conhecido.
   Os textos dos estoicos são resumos originais, nunca trechos de livros. */
import type { UserState } from "./types";

export interface BossStep { text: string; doneTs: number | null; experimentId: string | null }
export interface Boss { id: string; ts: number; region: string; title: string; steps: BossStep[]; defeatedTs: number | null }

export const BOSS_TEMPLATES: Record<string, { title: string; steps: string[] }> = {
  floresta: { title: "Ficar 10 minutos num café sem celular", steps: ["Ficar 2 minutos num café, com o celular no bolso", "Ficar 5 minutos sem pegar o celular", "Ficar 10 minutos observando o lugar"] },
  vale: { title: "Fazer uma pergunta numa reunião", steps: ["Anotar uma pergunta durante a reunião", "Fazer um comentário curto pelo chat", "Fazer uma pergunta em voz alta"] },
  montanhas: { title: "Ligar para marcar algo em vez de mandar mensagem", steps: ["Ligar para um atendimento automático", "Ligar para um lugar e perguntar o horário", "Ligar e marcar o horário"] },
  jardim: { title: "Aceitar um elogio só com “obrigado”", steps: ["Notar quando eu desvio um elogio", "Responder “obrigado” a um elogio pequeno", "Aceitar um elogio sem explicar nem devolver"] },
  templo: { title: "Dar uma opinião discordando com calma", steps: ["Dar uma opinião sobre algo leve", "Dizer que prefiro outra opção", "Discordar com calma de algo pequeno"] },
  horizonte: { title: "Ir a um encontro social e ficar até o fim combinado", steps: ["Ir por 15 minutos", "Ficar até a metade e conversar com uma pessoa", "Ficar até o fim combinado"] }
};

export const bossHp = (b: Boss) => b.steps.filter(s => !s.doneTs).length;

/** Condição de uma tarefa de missão, contada a partir de quando a missão foi aceita (leituras contam sempre).
    No Campo de Treino (tutorial) conta tudo o que você já fez: quem segue a meta de hoje faz a tarefa antes de
    falar com a Nina, e ouvir "faça uma tarefa" logo depois de fazer uma confunde. */
export type QuestCond =
  | { k: "mind"; n: number; ids?: string[] }
  | { k: "act"; n: number; ids?: string[] }
  | { k: "expPlanned"; n: number }
  | { k: "expDone"; n: number }
  | { k: "read"; id: string }
  | { k: "thought"; n: number; ids?: string[] }
  | { k: "journal"; n: number }
  | { k: "inv"; n: number }
  | { k: "bossStep"; n: number };

export interface Mentor {
  id: string; name: string; region: string; role: string;
  /** "treino": Campo de Treino do Aprendiz (para todos). "classe": mestre de uma classe (aparece para quem é dela ou de uma segunda classe dela). Sem valor: mentor de região. */
  kind?: "treino" | "classe";
  classId?: string;
  intro: string;
  quests: { title: string; text: string; cond: QuestCond }[];
  farewell: string;
  /** Item entregue ao fim (fonte "quest"). */
  reward: string;
  look: { robe: string; hair: string; accent: string };
}

export const MENTORS: Mentor[] = [
  { id: "lia", name: "Ermitã Lia", region: "floresta", role: "Guardiã da Floresta da Consciência", reward: "lanterna",
    intro: "Vivo entre árvores que não têm pressa. Posso te mostrar como notar o que acontece por dentro sem precisar consertar nada.",
    quests: [
      { title: "Sentar com o vento", text: "Faça duas práticas de mindfulness, de qualquer duração.", cond: { k: "mind", n: 2 } },
      { title: "Carros na rua", text: "Pratique Observar pensamentos uma vez.", cond: { k: "mind", n: 1, ids: ["m4"] } },
      { title: "Dar nome à sombra", text: "Quando um pensamento repetitivo aparecer, registre-o no bestiário.", cond: { k: "thought", n: 1 } }
    ],
    farewell: "Agora você sabe voltar. Leve esta lanterna: ela não espanta a escuridão, só mostra o próximo passo.",
    look: { robe: "#5b7a57", hair: "#d9d9d9", accent: "#f2d38a" } },
  { id: "tome", name: "Cartógrafo Tomé", region: "vale", role: "Desenhista de mapas do Vale da Atenção", reward: "luneta",
    intro: "Passei a vida desenhando mapas, e descobri que quem olha para fora quase não tem tempo de se vigiar. Vamos desenhar o seu?",
    quests: [
      { title: "Três detalhes", text: "Faça a tarefa Três detalhes do lugar.", cond: { k: "act", n: 1, ids: ["a6"] } },
      { title: "Trilha a pé", text: "Faça uma Caminhada no ambiente.", cond: { k: "act", n: 1, ids: ["a1"] } },
      { title: "O mapa da conversa", text: "Faça a tarefa Conversa com foco no assunto.", cond: { k: "act", n: 1, ids: ["a3"] } }
    ],
    farewell: "Seu mapa já tem trilhas. Esta luneta é para os detalhes que ainda vão aparecer.",
    look: { robe: "#3f7f8c", hair: "#6b4a2f", accent: "#c99a5b" } },
  { id: "rui", name: "Guia Rui", region: "montanhas", role: "Guia das Montanhas da Coragem", reward: "botas-guia",
    intro: "Ninguém sobe a montanha de uma vez. A gente escolhe a próxima pedra, testa e segue. Coração acelerado faz parte da trilha.",
    quests: [
      { title: "Escolher a trilha", text: "Planeje um experimento no Laboratório.", cond: { k: "expPlanned", n: 1 } },
      { title: "Primeira subida", text: "Conclua um experimento e registre o que aconteceu.", cond: { k: "expDone", n: 1 } },
      { title: "Pedra solta", text: "Faça um desafio de confiança ou espontaneidade.", cond: { k: "act", n: 1, ids: ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9"] } }
    ],
    farewell: "Você subiu sem esperar estar pronto. Estas botas são para as próximas trilhas, no seu ritmo.",
    look: { robe: "#a86b3c", hair: "#2f2a3a", accent: "#e7c67e" } },
  { id: "seneca", name: "Sêneca", region: "jardim", role: "Mentor do Jardim da Autovalorização", reward: "colar",
    intro: "Sofremos mais na imaginação do que na realidade, dizia eu nos meus dias. Aqui, cuidamos do jardim com atenção, não com cobrança.",
    quests: [
      { title: "A revisão da noite", text: "Leia o conteúdo A revisão da noite, na Biblioteca.", cond: { k: "read", id: "s8" } },
      { title: "Carta a si mesmo", text: "Escreva um registro no diário.", cond: { k: "journal", n: 1 } },
      { title: "Sementes de valor", text: "Adicione dois itens ao Inventário de Valor.", cond: { k: "inv", n: 2 } }
    ],
    farewell: "Seu jardim tem raízes agora. Use este colar à noite, quando revisar o dia com gentileza.",
    look: { robe: "#8f5a6b", hair: "#cfcfcf", accent: "#b8c2d6" } },
  { id: "epicteto", name: "Epicteto", region: "templo", role: "Mestre do Templo da Sabedoria", reward: "cajado",
    intro: "Algumas coisas dependem de nós, outras não. Quase toda a paz que procuramos está em saber a diferença.",
    quests: [
      { title: "A dicotomia", text: "Leia A dicotomia do controle, na Biblioteca.", cond: { k: "read", id: "s1" } },
      { title: "Duas colunas", text: "Faça a tarefa O que está sob meu controle.", cond: { k: "act", n: 1, ids: ["f1"] } },
      { title: "Desarmar a regra", text: "Registre um pensamento do Deveria ou do Tudo-ou-Nada.", cond: { k: "thought", n: 1, ids: ["deveria", "tudo"] } }
    ],
    farewell: "Você separou o seu do que não é seu. O cajado lembra disso a cada passo.",
    look: { robe: "#c9b48a", hair: "#4a3526", accent: "#6cc4b0" } },
  { id: "marco", name: "Marco Aurélio", region: "horizonte", role: "Mentor do Horizonte da Liberdade", reward: "manto-horizonte",
    intro: "Vista do alto, a maior parte do que nos aflige fica pequena. E o que resta é fazer bem a tarefa do momento.",
    quests: [
      { title: "A visão do alto", text: "Leia A visão do alto, na Biblioteca.", cond: { k: "read", id: "s4" } },
      { title: "A tarefa do momento", text: "Conclua três tarefas, de qualquer área.", cond: { k: "act", n: 3 } },
      { title: "Um degrau real", text: "Enfrente um degrau de um chefe que você escolheu.", cond: { k: "bossStep", n: 1 } }
    ],
    farewell: "O horizonte não é um lugar de chegada. É o que aparece quando você continua andando. Leve este manto.",
    look: { robe: "#5a3d6b", hair: "#b0a089", accent: "#e7c67e" } },
  { id: "nina", kind: "treino", name: "Instrutora Nina", region: "campo", role: "Instrutora do Campo de Treino", reward: "fita",
    intro: "Boas-vindas ao Campo de Treino! Aqui ninguém precisa estar pronto. Três tarefas curtas e você conhece o básico de tudo.",
    quests: [
      { title: "Primeiro passo", text: "Conclua uma tarefa, qualquer uma.", cond: { k: "act", n: 1 } },
      { title: "Respirar antes", text: "Faça uma prática de mindfulness, de qualquer duração.", cond: { k: "mind", n: 1 } },
      { title: "Conhecer um monstro", text: "Quando um pensamento repetitivo aparecer, registre-o no Bestiário.", cond: { k: "thought", n: 1 } }
    ],
    farewell: "Pronto, você conhece o básico. Leve esta fita: ela lembra que todo mundo começou aqui.",
    look: { robe: "#8fa3c7", hair: "#b5653a", accent: "#e7c67e" } },
  { id: "iara", kind: "classe", classId: "andarilho", name: "Iara", region: "vale", role: "Mestra dos Andarilhos", reward: "bussola",
    intro: "Andarilho não é quem anda muito. É quem repara no caminho. Vamos treinar o olhar para fora?",
    quests: [
      { title: "Estrada aberta", text: "Faça duas tarefas de atenção ao ambiente (Caminhada ou Três detalhes).", cond: { k: "act", n: 2, ids: ["a1", "a6"] } },
      { title: "Mercado sem espelho", text: "Faça a tarefa Compras sem ajustar a postura.", cond: { k: "act", n: 1, ids: ["a2"] } },
      { title: "O assunto, não eu", text: "Faça a tarefa Conversa com foco no assunto.", cond: { k: "act", n: 1, ids: ["a3"] } }
    ],
    farewell: "Você já sabe olhar para fora. A bússola não aponta o norte: aponta o mundo.",
    look: { robe: "#6f8f5a", hair: "#3a2a1f", accent: "#c99a5b" } },
  { id: "bento", kind: "classe", classId: "erudito", name: "Bento", region: "templo", role: "Mestre dos Eruditos", reward: "oculos",
    intro: "Entender ajuda, mas só quando vira ação. Leia, pense e depois teste na vida.",
    quests: [
      { title: "Coisas e julgamentos", text: "Leia Não são as coisas, são os julgamentos, na Biblioteca.", cond: { k: "read", id: "s2" } },
      { title: "Parecer iniciante", text: "Leia Aceitar parecer iniciante, na Biblioteca.", cond: { k: "read", id: "s3" } },
      { title: "Revisão justa", text: "Faça a tarefa Revisão do dia, sem tribunal.", cond: { k: "act", n: 1, ids: ["f2"] } }
    ],
    farewell: "Você leu e agiu. Estes óculos não mostram mais coisas, mostram as coisas como são.",
    look: { robe: "#5a6fb0", hair: "#cfcfcf", accent: "#e7c67e" } },
  { id: "yara", kind: "classe", classId: "sentinela", name: "Yara", region: "floresta", role: "Mestra das Sentinelas", reward: "sino",
    intro: "Sentinela não é quem nunca sente medo. É quem fica presente mesmo sentindo.",
    quests: [
      { title: "Ronda pelo corpo", text: "Pratique Consciência corporal.", cond: { k: "mind", n: 1, ids: ["m2"] } },
      { title: "Deixar estar", text: "Pratique Aceitação de sensações.", cond: { k: "mind", n: 1, ids: ["m6"] } },
      { title: "Três vigílias", text: "Faça mais três práticas de mindfulness, de qualquer tipo.", cond: { k: "mind", n: 3 } }
    ],
    farewell: "Sua vigília é firme. Toque o sino quando a mente fugir, e volte.",
    look: { robe: "#5f8f7c", hair: "#1f1f26", accent: "#e7c67e" } },
  { id: "otto", kind: "classe", classId: "alquimista", name: "Otto", region: "montanhas", role: "Mestre dos Alquimistas", reward: "frasco",
    intro: "Toda previsão ansiosa é uma hipótese. E hipótese a gente testa, não obedece.",
    quests: [
      { title: "Escrever a fórmula", text: "Planeje um experimento no Laboratório.", cond: { k: "expPlanned", n: 1 } },
      { title: "Duas reações", text: "Conclua dois experimentos e registre o que aconteceu.", cond: { k: "expDone", n: 2 } },
      { title: "O vidente errou", text: "Registre um pensamento do Vidente do Desastre.", cond: { k: "thought", n: 1, ids: ["vidente"] } }
    ],
    farewell: "Você tem dados agora, não só medo. Guarde neste frasco as previsões que não se cumpriram.",
    look: { robe: "#d9b56a", hair: "#8a4b2a", accent: "#6cc4b0" } },
  { id: "cora", kind: "classe", classId: "menestrel", name: "Cora", region: "horizonte", role: "Mestra dos Menestréis", reward: "alaude",
    intro: "Conversa boa é a que tem duas histórias. Vamos praticar a troca, não a apresentação.",
    quests: [
      { title: "Primeiro verso", text: "Faça a tarefa Iniciar uma conversa curta.", cond: { k: "act", n: 1, ids: ["e4"] } },
      { title: "Entrar na roda", text: "Faça um Comentário espontâneo ou Uma fala na conversa em grupo.", cond: { k: "act", n: 1, ids: ["e2", "e5"] } },
      { title: "Soltar a voz", text: "Cante junto ou dance uma música inteira.", cond: { k: "act", n: 1, ids: ["e6", "e7"] } }
    ],
    farewell: "Você já toca na roda. Leve este alaúde: a música é sempre de quem participa.",
    look: { robe: "#f0a36b", hair: "#5b3a2c", accent: "#7aa2f7" } },
  { id: "davi", kind: "classe", classId: "guardiao", name: "Davi", region: "jardim", role: "Mestre dos Guardiões", reward: "broquel",
    intro: "O primeiro que um Guardião protege é a si mesmo. Do crítico de dentro, não das pessoas de fora.",
    quests: [
      { title: "Carta de escudo", text: "Faça a tarefa Carta de autocompaixão.", cond: { k: "act", n: 1, ids: ["d2"] } },
      { title: "Três tesouros", text: "Adicione três itens ao Inventário de Valor.", cond: { k: "inv", n: 3 } },
      { title: "Desarmar o crítico", text: "Registre um pensamento do Crítico Interno, do Comparador ou do Rotulador.", cond: { k: "thought", n: 1, ids: ["critico", "comparador", "rotulador"] } }
    ],
    farewell: "Seu jardim está protegido. Este broquel defende do crítico, nunca das pessoas.",
    look: { robe: "#8f9bb5", hair: "#d8c07a", accent: "#d9a441" } }
];
export const MENTOR_BY_ID: Record<string, Mentor> = Object.fromEntries(MENTORS.map(m => [m.id, m]));

/** Mentores que aparecem para uma classe: os de região, o Campo de Treino e o mestre da própria linhagem. */
export function mentorsFor(cls: { id: string; parent: string | null; tier: number }) {
  const line = cls.tier === 2 ? cls.parent : cls.id;
  return {
    regional: MENTORS.filter(m => !m.kind),
    training: MENTORS.find(m => m.kind === "treino")!,
    master: MENTORS.find(m => m.kind === "classe" && m.classId === line) ?? null
  };
}

export interface QuestProgress { startedTs: number; doneTs: number | null }

type WorldState = Pick<UserState, "completions" | "mindfulness" | "experiments" | "reads" | "journal" | "inventory"> & { rpg: { thoughts: { ts: number; monsterId: string }[]; bosses: Boss[] } };

export function condCount(s: WorldState, c: QuestCond, since: number): { have: number; need: number } {
  const after = (ts: number) => ts >= since;
  switch (c.k) {
    case "mind": return { have: s.mindfulness.filter(m => after(m.ts) && (!c.ids || c.ids.includes(m.practiceId))).length, need: c.n };
    case "act": return { have: s.completions.filter(x => after(x.ts) && (!c.ids || c.ids.includes(x.activityId))).length, need: c.n };
    case "expPlanned": return { have: s.experiments.filter(e => after(e.ts)).length, need: c.n };
    case "expDone": return { have: s.experiments.filter(e => e.status === "concluido" && after(e.doneTs ?? e.ts)).length, need: c.n };
    case "read": return { have: s.reads[c.id] ? 1 : 0, need: 1 };
    case "thought": return { have: s.rpg.thoughts.filter(t => after(t.ts) && (!c.ids || c.ids.includes(t.monsterId))).length, need: c.n };
    case "journal": return { have: s.journal.filter(j => after(j.ts)).length, need: c.n };
    case "inv": return { have: s.inventory.filter(i => after(i.ts)).length, need: c.n };
    case "bossStep": return { have: s.rpg.bosses.flatMap(b => b.steps).filter(x => x.doneTs && after(x.doneTs)).length, need: c.n };
  }
}

/** Situação da cadeia de missões de um mentor. step = índice da missão atual (= quests.length quando completa). */
export function questStatus(s: WorldState, mentor: Mentor, p: QuestProgress | undefined) {
  if (!p) return { started: false, done: false, step: 0, progress: mentor.quests.map(() => ({ have: 0, need: 1 })) };
  const since = mentor.kind === "treino" ? 0 : p.startedTs;
  const progress = mentor.quests.map(q => condCount(s, q.cond, since));
  let step = 0;
  while (step < mentor.quests.length && progress[step].have >= progress[step].need) step++;
  return { started: true, done: !!p.doneTs || step >= mentor.quests.length, step, progress };
}
