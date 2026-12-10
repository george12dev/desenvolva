/* Equipamento: forma visível de guardar conquistas.
   - Todo item tem origem conhecida (conquista, nível de base, livro terminado, cartas, chefe, mentor). Nada é sorteado ou comprado.
   - Item não quebra e nunca é perdido: depois de ganho, fica guardado mesmo que a condição deixe de valer.
   - Item não dá bônus de XP. Ele mostra dicas na hora da prática, oferece atalhos e muda o visual.
   - Cartas de Aprendizado podem ser encaixadas em itens com encaixes; a sua resposta aparece junto com a dica. */
import { xpTotal } from "./rules";
import { baseLevel } from "./rpg";
import type { UserState } from "./types";

export type Slot = "cabeca" | "corpo" | "mao" | "pes" | "acessorio";
export type EquipSlot = "cabeca" | "corpo" | "mao" | "pes" | "acessorio1" | "acessorio2";
export const EQUIP_SLOTS: { id: EquipSlot; slot: Slot; label: string }[] = [
  { id: "cabeca", slot: "cabeca", label: "Cabeça" },
  { id: "corpo", slot: "corpo", label: "Corpo" },
  { id: "mao", slot: "mao", label: "Mão" },
  { id: "pes", slot: "pes", label: "Pés" },
  { id: "acessorio1", slot: "acessorio", label: "Acessório" },
  { id: "acessorio2", slot: "acessorio", label: "Acessório" }
];
/** Onde a dica do item aparece. */
export type GearContext = "any" | "social" | "experiment" | "mind" | "thought";

export type ItemSource =
  | { k: "achievement"; id: string }
  | { k: "base"; level: number }
  | { k: "book" }
  | { k: "cards"; n: number }
  | { k: "boss"; region: string }
  | { k: "quest"; mentor: string };

export interface Item {
  id: string; name: string; slot: Slot; desc: string;
  /** Dica curta mostrada na hora da prática. */
  tip: string; context: GearContext;
  sockets: 0 | 1 | 2;
  source: ItemSource;
  /** Cor usada no ícone e no visual do personagem. */
  color: string;
  shortcut?: { label: string; kind: "activity" | "mind" | "stoic" | "lab" | "thought"; id?: string };
}

const I = (id: string, name: string, slot: Slot, color: string, sockets: Item["sockets"], context: GearContext, source: ItemSource, desc: string, tip: string, shortcut?: Item["shortcut"]): Item =>
  ({ id, name, slot, color, sockets, context, source, desc, tip, shortcut });

export const ITEMS: Item[] = [
  I("bastao", "Bastão de Aprendiz", "mao", "#b98b5a", 0, "any", { k: "achievement", id: "first" },
    "Ganho no primeiro passo. Simples, firme e suficiente.", "Uma coisa de cada vez. Fazer pequeno também conta."),
  I("capuz", "Capuz do Viajante", "cabeca", "#6f8f5a", 1, "social", { k: "base", level: 10 },
    "Para quem já andou o bastante para saber que o caminho é feito de passos pequenos.", "Ao chegar, repare em três detalhes do lugar antes de qualquer coisa.",
    { label: "Três detalhes do lugar", kind: "activity", id: "a6" }),
  I("faixa", "Faixa da Respiração", "cabeca", "#a08ce6", 1, "mind", { k: "achievement", id: "mind5" },
    "Lembra que a âncora está sempre com você.", "Três respirações notando só o ar entrando e saindo.",
    { label: "Atenção à respiração", kind: "mind", id: "m1" }),
  I("luvas", "Luvas de Alquimia", "mao", "#d9b56a", 1, "experiment", { k: "achievement", id: "lab1" },
    "Para quem já testou uma previsão na vida real.", "Antes de começar, escreva a previsão em uma frase. Depois, só os fatos.",
    { label: "Novo experimento", kind: "lab" }),
  I("avental", "Avental do Laboratório", "corpo", "#c9a25a", 2, "experiment", { k: "achievement", id: "lab5" },
    "Manchado de cinco experimentos. Cada mancha é um dado.", "Errar a previsão é informação, não fracasso."),
  I("manto", "Manto da Presença", "corpo", "#7362b3", 2, "mind", { k: "achievement", id: "mind15" },
    "Tecido de quinze voltas ao momento presente.", "Se a mente fugiu muitas vezes, você praticou muitas vezes."),
  I("broche", "Broche de Valor", "acessorio", "#e0a3b8", 1, "any", { k: "achievement", id: "inv5" },
    "Guarda as qualidades que você anotou.", "Lembre de uma qualidade sua que não depende de aprovação."),
  I("anel", "Anel da Dicotomia", "acessorio", "#6cc4b0", 1, "any", { k: "achievement", id: "stoic3" },
    "Duas metades: o que depende de você e o que não depende.", "Pergunta rápida: isso depende de mim?",
    { label: "O que está sob meu controle", kind: "activity", id: "f1" }),
  I("botas-escudo", "Botas sem Escudo", "pes", "#8fa3c7", 1, "social", { k: "achievement", id: "safety3" },
    "Mais leves sem os comportamentos de segurança.", "Escolha um escudo para deixar em casa hoje."),
  I("pena", "Pena do Diário", "mao", "#f2e2b8", 1, "thought", { k: "achievement", id: "journal5" },
    "Escreveu cinco vezes. A pena já conhece sua letra.", "Escreva como falaria com um amigo.",
    { label: "Registrar pensamento", kind: "thought" }),
  I("botas-subida", "Botas da Subida", "pes", "#c27848", 2, "social", { k: "achievement", id: "brave" },
    "Para trilhas íngremes, no seu ritmo.", "Coração acelerado não é sinal para parar. É sinal de que você está subindo."),
  I("mapa", "Mapa das Seis Trilhas", "acessorio", "#e7c67e", 2, "any", { k: "achievement", id: "areas6" },
    "Todas as áreas praticadas pelo menos uma vez.", "Hoje, que tal uma área que você pratica menos?"),
  I("amuleto", "Amuleto do Recomeço", "acessorio", "#f0a36b", 1, "any", { k: "achievement", id: "return" },
    "Para quem voltou depois de uma pausa.", "Voltar é o que importa. Nada foi perdido."),
  I("marcador", "Marcador de Página", "acessorio", "#d96b6b", 1, "any", { k: "book" },
    "Ganho ao terminar um livro.", "Uma ideia lida só vira sua quando é praticada."),
  I("grimorio", "Grimório de Cartas", "mao", "#5a6fb0", 2, "thought", { k: "cards", n: 5 },
    "Guarda cinco cartas de monstros que você já enfrentou.", "Dê nome ao padrão. O pensamento é um pensamento, não um fato.",
    { label: "Registrar pensamento", kind: "thought" }),
  I("capa", "Capa do Caminho", "corpo", "#3f7f8c", 2, "social", { k: "base", level: 25 },
    "Nível de base 25. A capa já viu muitas estradas.", "Participar, não fiscalizar: a atenção vai para fora."),
  I("coroa", "Coroa Serena", "cabeca", "#f3d48b", 2, "any", { k: "base", level: 50 },
    "Nível de base 50. Não é sobre reinar, é sobre não precisar provar nada.", "Você não precisa estar calmo para agir."),

  // chefes: o primeiro chefe vencido em cada região
  I("coroa-folhas", "Coroa de Folhas", "cabeca", "#7fb36b", 2, "mind", { k: "boss", region: "floresta" },
    "Do chefe da Floresta da Consciência.", "Note o que está acontecendo agora, por dentro e por fora."),
  I("botas-vale", "Botas do Vale", "pes", "#7aa2f7", 2, "social", { k: "boss", region: "vale" },
    "Do chefe do Vale da Atenção.", "Seus pés no chão, sua atenção no lugar."),
  I("elmo", "Elmo da Montanha", "cabeca", "#9aa3b8", 2, "experiment", { k: "boss", region: "montanhas" },
    "Do chefe das Montanhas da Coragem.", "Um degrau menor também é subida."),
  I("tunica-jardim", "Túnica do Jardim", "corpo", "#e0a3b8", 2, "any", { k: "boss", region: "jardim" },
    "Do chefe do Jardim da Autovalorização.", "Seu valor não está em jogo nesta situação."),
  I("pergaminho", "Pergaminho do Templo", "mao", "#e7d3a1", 2, "any", { k: "boss", region: "templo" },
    "Do chefe do Templo da Sabedoria.", "Faça a sua parte e solte o resultado."),
  I("asa", "Asa do Horizonte", "acessorio", "#cfe3ff", 2, "social", { k: "boss", region: "horizonte" },
    "Do chefe do Horizonte da Liberdade.", "Você já fez coisas mais difíceis do que imaginava."),

  // mentores: recompensa no fim de cada cadeia de missões
  I("lanterna", "Lanterna da Ermitã", "mao", "#f2d38a", 1, "mind", { k: "quest", mentor: "lia" },
    "Presente da Ermitã Lia.", "Quando a mente se perder, volte à âncora sem bronca.", { label: "Observar pensamentos", kind: "mind", id: "m4" }),
  I("luneta", "Luneta do Cartógrafo", "acessorio", "#c99a5b", 1, "social", { k: "quest", mentor: "tome" },
    "Presente do Cartógrafo Tomé.", "Procure um detalhe do lugar que ninguém mais notou.", { label: "Caminhada no ambiente", kind: "activity", id: "a1" }),
  I("botas-guia", "Botas do Guia", "pes", "#a86b3c", 1, "experiment", { k: "quest", mentor: "rui" },
    "Presente do Guia Rui.", "Escolha o degrau que dá para subir hoje.", { label: "Novo experimento", kind: "lab" }),
  I("colar", "Colar da Revisão", "acessorio", "#b8c2d6", 1, "any", { k: "quest", mentor: "seneca" },
    "Presente de Sêneca.", "À noite, revise o dia como um amigo justo, não como um juiz."),
  I("cajado", "Cajado do Filósofo", "mao", "#6cc4b0", 2, "any", { k: "quest", mentor: "epicteto" },
    "Presente de Epicteto.", "Separe o que é seu do que não é, e aja só no que é seu.", { label: "O que está sob meu controle", kind: "activity", id: "f1" }),
  I("manto-horizonte", "Manto do Horizonte", "corpo", "#5a6fb0", 2, "social", { k: "quest", mentor: "marco" },
    "Presente de Marco Aurélio.", "Faça bem a tarefa do momento. Isso basta."),

  // Campo de Treino e mestres de classe
  I("fita", "Fita de Aprendiz", "cabeca", "#e7c67e", 1, "any", { k: "quest", mentor: "nina" },
    "Presente da Instrutora Nina, no fim do Campo de Treino.", "Começar pequeno é começar."),
  I("bussola", "Bússola do Andarilho", "acessorio", "#c99a5b", 1, "social", { k: "quest", mentor: "iara" },
    "Presente de Iara, mestra dos Andarilhos.", "Escolha uma direção e caminhe olhando o caminho, não o espelho.", { label: "Caminhada no ambiente", kind: "activity", id: "a1" }),
  I("oculos", "Óculos do Erudito", "cabeca", "#5a6fb0", 1, "thought", { k: "quest", mentor: "bento" },
    "Presente de Bento, mestre dos Eruditos.", "É um fato ou um julgamento sobre o fato?", { label: "Revisão do dia", kind: "activity", id: "f2" }),
  I("sino", "Sino da Vigília", "mao", "#a08ce6", 1, "mind", { k: "quest", mentor: "yara" },
    "Presente de Yara, mestra das Sentinelas.", "Um toque do sino: volte para o corpo, sem bronca.", { label: "Aceitação de sensações", kind: "mind", id: "m6" }),
  I("frasco", "Frasco do Alquimista", "mao", "#6cc4b0", 1, "experiment", { k: "quest", mentor: "otto" },
    "Presente de Otto, mestre dos Alquimistas.", "Qual é a previsão? Agora vá buscar o dado.", { label: "Novo experimento", kind: "lab" }),
  I("alaude", "Alaúde do Menestrel", "mao", "#f0a36b", 1, "social", { k: "quest", mentor: "cora" },
    "Presente de Cora, mestra dos Menestréis.", "Pergunte sobre a história do outro e escute até o fim.", { label: "Iniciar uma conversa curta", kind: "activity", id: "e4" }),
  I("broquel", "Broquel do Guardião", "mao", "#b8c2d6", 1, "any", { k: "quest", mentor: "davi" },
    "Presente de Davi, mestre dos Guardiões.", "Proteja-se do crítico, não das pessoas.", { label: "Carta de autocompaixão", kind: "activity", id: "d2" }),
  I("album", "Álbum de Cartas", "acessorio", "#7aa2f7", 2, "thought", { k: "cards", n: 10 },
    "Dez cartas de monstros diferentes. Você já conhece bem o bestiário.", "Qual monstro é este? Você já sabe responder a ele.",
    { label: "Registrar pensamento", kind: "thought" })
];
/** Itens de mestres de outras classes ficam fora da lista (ninguém troca de classe). */
export function itemVisibleFor(it: Item, masterId: string | null, classMasters: string[]): boolean {
  return !(it.source.k === "quest" && classMasters.includes(it.source.mentor) && it.source.mentor !== masterId);
}
export const ITEM_BY_ID: Record<string, Item> = Object.fromEntries(ITEMS.map(i => [i.id, i]));

type ItemState = Pick<UserState, "xp" | "achievements" | "books"> & { rpg: { cards: Record<string, string> } } & { bossesDone?: string[]; questsDone?: string[] };

/** Itens cuja condição está cumprida agora (os já ganhos ficam guardados à parte e nunca saem). */
export function itemsEarned(s: ItemState, extra: { bosses?: string[]; quests?: string[] } = {}): string[] {
  const base = baseLevel(xpTotal(s)).n;
  const finished = s.books.some(b => b.total > 0 && b.current >= b.total);
  const cards = Object.keys(s.rpg.cards).length;
  return ITEMS.filter(i => {
    const src = i.source;
    switch (src.k) {
      case "achievement": return !!s.achievements[src.id];
      case "base": return base >= src.level;
      case "book": return finished;
      case "cards": return cards >= src.n;
      case "boss": return !!extra.bosses?.includes(src.region);
      case "quest": return !!extra.quests?.includes(src.mentor);
    }
  }).map(i => i.id);
}

export function sourceLabel(src: ItemSource, names: { achievements?: Record<string, string>; regions?: Record<string, string>; mentors?: Record<string, string> } = {}): string {
  switch (src.k) {
    case "achievement": return `Conquista: ${names.achievements?.[src.id] ?? src.id}`;
    case "base": return `Nível de base ${src.level}`;
    case "book": return "Terminar um livro";
    case "cards": return `Juntar ${src.n} cartas`;
    case "boss": return `Vencer um chefe ${names.regions?.[src.region] ? `em ${names.regions[src.region]}` : "desta região"}`;
    case "quest": return `Completar as missões de ${names.mentors?.[src.mentor] ?? "um mentor"}`;
  }
}

/** Dicas do equipamento para um contexto de prática: dica do item + respostas das cartas encaixadas. */
export function gearTips(rpg: { items: Record<string, number>; equipment: Record<string, string>; sockets: Record<string, string>; cards: Record<string, string>; thoughts: { id: string; response: string }[] }, context: GearContext) {
  const out: { item: Item; cards: { monsterId: string; response: string }[] }[] = [];
  for (const itemId of new Set(Object.values(rpg.equipment))) {
    const item = ITEM_BY_ID[itemId];
    if (!item || !rpg.items[itemId] || (item.context !== "any" && item.context !== context)) continue;
    const cards = [0, 1].slice(0, item.sockets).map(i => rpg.sockets[`${itemId}:${i}`]).filter(Boolean).map(monsterId => {
      const rec = rpg.thoughts.find(t => t.id === rpg.cards[monsterId]);
      return rec ? { monsterId, response: rec.response } : null;
    }).filter(Boolean) as { monsterId: string; response: string }[];
    out.push({ item, cards });
  }
  return out;
}
