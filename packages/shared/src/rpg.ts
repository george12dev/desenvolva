/* Camada RPG: classes, nível de base e nível de classe.
   Regras (ver docs/RPG.md):
   - a classe muda história, visual e caminho sugerido; nunca o que se pode praticar nem quanto vale;
   - todo XP vem das mesmas ações de sempre e conta para os dois níveis ao mesmo tempo;
   - nada regride: não há perda de XP, e avançar de classe mantém tudo o que foi aprendido;
   - não existe troca de classe (só uma reescolha nos primeiros 7 dias da primeira classe). */
import { xpTotal } from "./rules";
import type { FocusAreaId, PriorityId, SkillId, UserState } from "./types";
import type { ThoughtRecord } from "./rpg-monsters";
import type { Boss, QuestProgress } from "./rpg-world";

export type ClassTier = 0 | 1 | 2;
/** Áreas da árvore de habilidades (todas as classes têm todas). */
export type AreaId = "atencao" | "mindful" | "estoico" | "experimento" | "conversa" | "esponta" | "estima" | "comunica" | "corpo" | "autocomp" | "valores";
export const AREAS: { id: AreaId; name: string; color: string }[] = [
  { id: "atencao", name: "Atenção externa", color: "#7aa2f7" },
  { id: "mindful", name: "Mindfulness", color: "#a08ce6" },
  { id: "estoico", name: "Estoicismo", color: "#6cc4b0" },
  { id: "experimento", name: "Experimentos", color: "#d9b56a" },
  { id: "conversa", name: "Conversa", color: "#f0a36b" },
  { id: "esponta", name: "Espontaneidade", color: "#ef8f8f" },
  { id: "estima", name: "Autoestima", color: "#e0a3b8" },
  // áreas novas (docs/specs/novas-areas.md): só prática, sem região nem técnica própria no Kit
  { id: "comunica", name: "Comunicação", color: "#f2c46b" },
  { id: "corpo", name: "Corpo e sono", color: "#8fc7e8" },
  { id: "autocomp", name: "Autocompaixão", color: "#d7a0d9" },
  { id: "valores", name: "Valores e propósito", color: "#9ccf8a" }
];
/** Áreas novas: só entram no balanço "menos praticada" depois da primeira tarefa feita nelas. */
export const NEW_AREAS: AreaId[] = ["comunica", "corpo", "autocomp", "valores"];
/** Opções de "Áreas em destaque": as habilidades e depois as áreas novas. */
export const focusOptions = (skills: { id: SkillId; short: string; color: string }[]): { id: PriorityId; short: string; color: string }[] =>
  [...skills.map(s => ({ id: s.id as PriorityId, short: s.short, color: s.color })), ...FOCUS_AREAS];
/** As áreas novas como opções de "Áreas em destaque" (nome curto para o chip). */
export const FOCUS_AREAS: { id: FocusAreaId; short: string; color: string }[] = [
  { id: "comunica", short: "Comunicação", color: "#f2c46b" },
  { id: "corpo", short: "Corpo e sono", color: "#8fc7e8" },
  { id: "autocomp", short: "Autocompaixão", color: "#d7a0d9" },
  { id: "valores", short: "Valores", color: "#9ccf8a" }
];

export interface Palette { skin: string; hair: string; outfit: string; dark: string; accent: string; boots: string }
export interface RpgClass {
  id: string; name: string; tier: ClassTier; parent: string | null;
  archetype: string; desc: string;
  /** Região do primeiro mentor que aparece. */
  region: string;
  /** Ordem sugerida das áreas na árvore (só destaque; tudo fica disponível). */
  path: AreaId[];
  hat: "aprendiz" | "andarilho" | "erudito" | "sentinela" | "alquimista" | "menestrel" | "guardiao";
  palette: Palette;
}

const SKIN = "#f2c9a0";
const C = (id: string, name: string, tier: ClassTier, parent: string | null, hat: RpgClass["hat"], region: string, path: AreaId[], archetype: string, desc: string, p: Omit<Palette, "skin">): RpgClass =>
  ({ id, name, tier, parent, hat, region, path, archetype, desc, palette: { skin: SKIN, ...p } });

export const CLASSES: RpgClass[] = [
  C("aprendiz", "Aprendiz", 0, null, "aprendiz", "floresta", ["mindful", "atencao", "estima", "estoico", "experimento", "conversa", "esponta"],
    "Está começando a jornada", "Todo mundo começa aqui. Experimente um pouco de cada coisa; no nível 10 de classe você escolhe seu caminho.",
    { hair: "#6b4a2f", outfit: "#8fa3c7", dark: "#5c6f94", accent: "#e7c67e", boots: "#5a4636" }),

  C("andarilho", "Andarilho", 1, "aprendiz", "andarilho", "vale", ["atencao", "conversa", "mindful", "experimento", "esponta", "estoico", "estima"],
    "Aprende explorando o mundo lá fora", "Gosta de sair, observar lugares e pessoas, e descobrir que o mundo é mais interessante do que o próprio reflexo.",
    { hair: "#4a3526", outfit: "#6f8f5a", dark: "#4b6640", accent: "#c99a5b", boots: "#4a3a2c" }),
  C("erudito", "Erudito", 1, "aprendiz", "erudito", "templo", ["estoico", "mindful", "estima", "experimento", "atencao", "conversa", "esponta"],
    "Aprende entendendo e refletindo", "Gosta de entender por que as coisas funcionam. Usa a filosofia e a reflexão como mapa para agir.",
    { hair: "#2f2a3a", outfit: "#5a6fb0", dark: "#3d4d85", accent: "#e7c67e", boots: "#3a3346" }),
  C("sentinela", "Sentinela", 1, "aprendiz", "sentinela", "floresta", ["mindful", "atencao", "estoico", "estima", "experimento", "conversa", "esponta"],
    "Aprende pela calma e presença", "Treina ficar presente no que está acontecendo, mesmo quando o corpo grita. A calma é treino, não talento.",
    { hair: "#1f1f26", outfit: "#5f8f7c", dark: "#3e6658", accent: "#e7c67e", boots: "#3b3550" }),
  C("alquimista", "Alquimista", 1, "aprendiz", "alquimista", "montanhas", ["experimento", "esponta", "atencao", "conversa", "estoico", "mindful", "estima"],
    "Aprende testando hipóteses", "Trata previsões como hipóteses e o dia a dia como laboratório. Errar a previsão é dado, não fracasso.",
    { hair: "#8a4b2a", outfit: "#d9b56a", dark: "#a8853f", accent: "#6cc4b0", boots: "#5b432c" }),
  C("menestrel", "Menestrel", 1, "aprendiz", "menestrel", "horizonte", ["conversa", "esponta", "atencao", "estima", "experimento", "mindful", "estoico"],
    "Aprende pelas pessoas e histórias", "Se interessa pelas histórias dos outros. Conversa é troca, não prova de desempenho.",
    { hair: "#b5653a", outfit: "#f0a36b", dark: "#c27848", accent: "#7aa2f7", boots: "#5b3a2c" }),
  C("guardiao", "Guardião", 1, "aprendiz", "guardiao", "jardim", ["estima", "mindful", "estoico", "conversa", "atencao", "experimento", "esponta"],
    "Aprende cuidando de si e dos outros", "Protege o próprio valor do crítico interno e trata a si mesmo como trataria um amigo.",
    { hair: "#d8c07a", outfit: "#8f9bb5", dark: "#5f6a86", accent: "#d9a441", boots: "#4b4f60" }),

  C("cartografo", "Cartógrafo", 2, "andarilho", "andarilho", "vale", ["atencao", "mindful", "conversa", "experimento", "estoico", "esponta", "estima"],
    "Desenha o mundo com atenção", "Transforma qualquer lugar em mapa: detalhes, rotas, pessoas. Onde antes havia tensão, agora há território.",
    { hair: "#4a3526", outfit: "#3f7f8c", dark: "#2c5c66", accent: "#e7c67e", boots: "#4a3a2c" }),
  C("batedor", "Batedor", 2, "andarilho", "andarilho", "montanhas", ["atencao", "esponta", "experimento", "conversa", "mindful", "estoico", "estima"],
    "Vai na frente e abre caminho", "Encara o desconhecido em passos pequenos e volta com notícias: quase sempre foi melhor do que o previsto.",
    { hair: "#4a3526", outfit: "#7d6a3d", dark: "#58492a", accent: "#d96b4b", boots: "#3b2f24" }),
  C("filosofo", "Filósofo", 2, "erudito", "erudito", "templo", ["estoico", "estima", "mindful", "atencao", "experimento", "conversa", "esponta"],
    "Pensa para agir melhor", "Separa o que depende de si do que não depende, e gasta energia só onde ela muda alguma coisa.",
    { hair: "#2f2a3a", outfit: "#3d3d6b", dark: "#2a2a4d", accent: "#e7c67e", boots: "#2a2533" }),
  C("conselheiro", "Conselheiro", 2, "erudito", "erudito", "jardim", ["estoico", "conversa", "estima", "mindful", "atencao", "experimento", "esponta"],
    "Leva a sabedoria para as conversas", "Usa o que aprendeu para ouvir melhor e falar com mais calma, inclusive consigo mesmo.",
    { hair: "#2f2a3a", outfit: "#6b4f8f", dark: "#4d3868", accent: "#6cc4b0", boots: "#2a2533" }),
  C("monge", "Monge", 2, "sentinela", "sentinela", "floresta", ["mindful", "estoico", "estima", "atencao", "experimento", "conversa", "esponta"],
    "Faz da presença um lugar", "Volta ao momento presente quantas vezes for preciso, sem brigar com o que sente.",
    { hair: "#1f1f26", outfit: "#c9874a", dark: "#9a6334", accent: "#f2e2b8", boots: "#4a3626" }),
  C("vigia", "Vigia Sereno", 2, "sentinela", "sentinela", "vale", ["mindful", "atencao", "conversa", "esponta", "estoico", "experimento", "estima"],
    "Calmo no meio do movimento", "Leva a calma para lugares cheios. Observa o ambiente em vez de vigiar a si mesmo.",
    { hair: "#1f1f26", outfit: "#4f6fa8", dark: "#36507f", accent: "#cfe3ff", boots: "#2b3346" }),
  C("inventor", "Inventor", 2, "alquimista", "alquimista", "montanhas", ["experimento", "estoico", "atencao", "esponta", "conversa", "mindful", "estima"],
    "Cria os próprios experimentos", "Desenha testes cada vez mais criativos para descobrir o que é verdade sobre o mundo social.",
    { hair: "#8a4b2a", outfit: "#5b8f7a", dark: "#3f6857", accent: "#f0c35a", boots: "#4a3a2c" }),
  C("ensaista", "Mestre de Ensaios", 2, "alquimista", "alquimista", "horizonte", ["experimento", "esponta", "conversa", "atencao", "mindful", "estima", "estoico"],
    "Troca o ensaio pela ação", "Aprendeu que o melhor ensaio é a tentativa real, imperfeita e curta.",
    { hair: "#8a4b2a", outfit: "#b0564a", dark: "#863d33", accent: "#f2d38a", boots: "#4a2f28" }),
  C("bardo", "Bardo", 2, "menestrel", "menestrel", "horizonte", ["esponta", "conversa", "estima", "atencao", "experimento", "mindful", "estoico"],
    "Fala, canta e improvisa", "Descobriu que espontaneidade é prática, e que errar em voz alta raramente é o desastre previsto.",
    { hair: "#b5653a", outfit: "#c0577d", dark: "#90405c", accent: "#f2d38a", boots: "#4b2a38" }),
  C("anfitriao", "Anfitrião", 2, "menestrel", "menestrel", "jardim", ["conversa", "atencao", "estima", "mindful", "experimento", "esponta", "estoico"],
    "Faz os outros se sentirem bem-vindos", "Tira o foco de si cuidando de quem está ao redor. Perguntas abertas são sua especialidade.",
    { hair: "#b5653a", outfit: "#5a9e8f", dark: "#3e7569", accent: "#f0a36b", boots: "#2f4a44" }),
  C("paladino", "Paladino", 2, "guardiao", "guardiao", "jardim", ["estima", "esponta", "conversa", "estoico", "atencao", "mindful", "experimento"],
    "Defende o próprio valor", "Enfrenta o crítico interno com firmeza gentil e segue agindo de acordo com seus valores.",
    { hair: "#d8c07a", outfit: "#e2e6ef", dark: "#a8aec0", accent: "#e7c67e", boots: "#5a5f73" }),
  C("protetor", "Protetor", 2, "guardiao", "guardiao", "floresta", ["estima", "mindful", "conversa", "estoico", "atencao", "experimento", "esponta"],
    "Cuida com autocompaixão", "Trata os próprios tropeços com a mesma bondade que oferece aos amigos, e por isso arrisca mais.",
    { hair: "#d8c07a", outfit: "#7fa37a", dark: "#5b7a57", accent: "#e0a3b8", boots: "#3f4a3c" })
];
export const CLASS_BY_ID: Record<string, RpgClass> = Object.fromEntries(CLASSES.map(c => [c.id, c]));

/* ---------- curvas ---------- */
export const BASE_CAP = 99;
export const JOB_CAPS: Record<ClassTier, number> = { 0: 10, 1: 50, 2: 70 };
/** Nível de classe exigido para avançar. */
export const ADVANCE_AT: Record<ClassTier, number> = { 0: 10, 1: 40, 2: Infinity };
export const REPICK_DAYS = 7;

/** XP total para chegar ao nível de base n. */
export const baseXp = (n: number) => Math.round(12 * Math.pow(Math.max(0, n - 1), 1.75));
/** XP de classe para chegar ao nível de classe n. */
export const jobXp = (n: number) => Math.round(20 * Math.pow(Math.max(0, n - 1), 1.6));

function levelOf(xp: number, curve: (n: number) => number, cap: number) {
  let n = 1;
  while (n < cap && xp >= curve(n + 1)) n++;
  const cur = curve(n), next = n < cap ? curve(n + 1) : null;
  return { n, xp, cur, next, pct: next === null ? 100 : ((xp - cur) / (next - cur)) * 100, toNext: next === null ? 0 : next - xp };
}
export const baseLevel = (total: number) => levelOf(total, baseXp, BASE_CAP);
export const jobLevel = (xp: number, tier: ClassTier) => levelOf(xp, jobXp, JOB_CAPS[tier]);

/** Nível (de base) em que a escolha de classe abre: o mesmo XP do nível 10 de Aprendiz.
    O nível de classe não aparece mais na tela; o único número visível é o Nível. */
export const CLASS_OPENS_AT = baseLevel(jobXp(ADVANCE_AT[0])).n;

/* ---------- personagem ---------- */
export interface Character {
  classId: string;
  /** XP total no momento em que a classe atual começou (o XP de classe é o que veio depois). */
  classXpBase: number;
  classAt: number;
  firstClassId: string | null;
  /** Nível de classe final da primeira classe (conta pontos de habilidade). */
  firstClassLevel: number | null;
  repickUsed: boolean;
}
export const NEW_CHARACTER = (now = Date.now()): Character => ({ classId: "aprendiz", classXpBase: 0, classAt: now, firstClassId: null, firstClassLevel: null, repickUsed: false });

export interface RpgState {
  character: Character;
  /** Habilidades aprendidas: id → etapas compradas (1 a 3). */
  skills: Record<string, number>;
  /** Pensamentos registrados (monstros vencidos). */
  thoughts: ThoughtRecord[];
  /** Cartas: monstro → registro cuja resposta está na carta. */
  cards: Record<string, string>;
  /** Itens ganhos (id → quando). Nunca são perdidos. */
  items: Record<string, number>;
  /** Espaço equipado → item. */
  equipment: Record<string, string>;
  /** "item:encaixe" → monstro cuja carta está encaixada. */
  sockets: Record<string, string>;
  /** Chefes escolhidos (situações reais com escada de degraus). */
  bosses: Boss[];
  /** Missões de mentores aceitas: mentor → progresso. */
  quests: Record<string, QuestProgress>;
}

export function charInfo(s: Pick<UserState, "xp"> & { rpg: RpgState }, now = Date.now()) {
  const ch = s.rpg.character;
  const cls = CLASS_BY_ID[ch.classId] ?? CLASS_BY_ID.aprendiz;
  const total = xpTotal(s);
  const base = baseLevel(total);
  const job = jobLevel(Math.max(0, total - ch.classXpBase), cls.tier);
  const skillPoints =
    (cls.tier === 0 ? job.n - 1 : JOB_CAPS[0] - 1) +
    (cls.tier === 1 ? job.n - 1 : cls.tier === 2 ? (ch.firstClassLevel ?? ADVANCE_AT[1]) - 1 : 0) +
    (cls.tier === 2 ? job.n - 1 : 0);
  const spent = Object.values(s.rpg.skills ?? {}).reduce((a, b) => a + b, 0);
  const pointsFree = Math.max(0, skillPoints - spent);
  /** A classe é escolhida uma vez, ao sair de Aprendiz. Não há segunda classe nova (quem já tem uma, mantém). */
  const options = cls.tier === 0 ? CLASSES.filter(c => c.parent === cls.id) : [];
  const canAdvance = cls.tier === 0 && job.n >= ADVANCE_AT[0];
  const repickUntil = ch.classAt + REPICK_DAYS * 864e5;
  const canRepick = cls.tier === 1 && !ch.repickUsed && now < repickUntil;
  return { cls, base, job, total, skillPoints, pointsFree, options, canAdvance, canRepick, repickUntil, classOpensAt: CLASS_OPENS_AT };
}

/** Diferença de níveis entre dois momentos (para avisos de subida). */
export function rpgDiff(before: ReturnType<typeof charInfo>, after: ReturnType<typeof charInfo>, items: { before: Record<string, number>; after: Record<string, number> } = { before: {}, after: {} }) {
  return {
    items: Object.keys(items.after).filter(k => !items.before[k]),
    base: after.base.n > before.base.n ? after.base.n : null,
    job: after.cls.id === before.cls.id && after.job.n > before.job.n ? after.job.n : null,
    advance: after.canAdvance && !before.canAdvance
  };
}
