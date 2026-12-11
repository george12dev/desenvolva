/* "Seu caminho no app": a ordem sugerida para conhecer o app, um passo por vez.
   Responde "o que eu faço primeiro, e depois?". Cada passo se marca sozinho pelo que já existe
   no histórico. Nada fica bloqueado: dá para pular, fazer fora de ordem ou ignorar tudo. Nada aqui
   dá ou tira XP. Com o RPG discreto, os passos do RPG saem da lista. */
import type { UserState } from "./types";

export interface PathStep {
  id: string;
  title: string;
  /** Uma frase do que é e por que vem agora. */
  text: string;
  href: string;
  rpg?: boolean;
  done: (s: UserState) => boolean;
}

const n = (o: object | undefined) => Object.keys(o ?? {}).length;

export const PATH: PathStep[] = [
  { id: "missao", title: "Fazer uma missão", text: "O coração do app: uma prática curta no mundo real. Comece pela meta de hoje.", href: "/treinar/?tab=missoes", done: s => s.completions.length > 0 },
  { id: "mindful", title: "Fazer uma pausa de atenção plena", text: "Cinco minutos para treinar para onde vai a atenção.", href: "/treinar/?tab=mindfulness", done: s => s.mindfulness.length > 0 },
  { id: "ler", title: "Ler uma ideia ou conceito", text: "Textos curtos que explicam o porquê das práticas.", href: "/biblioteca/", done: s => n(s.reads) > 0 },
  { id: "estima", title: "Escrever no diário de autoestima", text: "Anotar algo que você fez ou valoriza, sem julgamento.", href: "/treinar/?tab=autoestima", done: s => s.journal.length + s.inventory.length > 0 },
  { id: "pensamento", title: "Registrar um pensamento no Bestiário", text: "Dar nome a um padrão de pensamento e responder a ele.", href: "/evolucao/?tab=personagem&win=bestiario", rpg: true, done: s => (s.rpg?.thoughts.length ?? 0) > 0 },
  { id: "habilidade", title: "Aprender uma habilidade", text: "Use os pontos que você ganhou praticando na árvore de habilidades.", href: "/evolucao/?tab=personagem&win=habilidades", rpg: true, done: s => n(s.rpg?.skills) > 0 },
  { id: "mentor", title: "Começar a missão de um mentor", text: "Três passos curtos, sem prazo, que terminam num item.", href: "/evolucao/?tab=personagem&win=missoes", rpg: true, done: s => n(s.rpg?.quests) > 0 },
  { id: "experimento", title: "Planejar um experimento", text: "No Laboratório, você testa uma previsão numa situação real e vê o que acontece.", href: "/treinar/?tab=laboratorio", done: s => s.experiments.length > 0 },
  { id: "equipar", title: "Equipar um item da Mochila", text: "Itens que você ganhou guardam lembranças do que você fez.", href: "/evolucao/?tab=personagem&win=equipamento", rpg: true, done: s => n(s.rpg?.equipment) > 0 },
  { id: "livro", title: "Começar um livro", text: "Acompanhe uma leitura no seu ritmo.", href: "/biblioteca/?tab=livros", done: s => s.books.length > 0 },
  { id: "chefe", title: "Escolher um chefe, quando se sentir pronto", text: "Uma situação real que você evita, dividida em degraus pequenos. Sem pressa.", href: "/evolucao/?tab=personagem&win=missoes", rpg: true, done: s => (s.rpg?.bosses.length ?? 0) > 0 }
];

export interface PathView { steps: { id: string; title: string; text: string; href: string; done: boolean }[]; next: number; doneN: number }

/** Os passos com o estado de cada um e o índice do próximo não feito (-1 quando tudo foi visto). */
export function appPath(s: UserState): PathView {
  const steps = PATH.filter(p => !(p.rpg && s.profile.rpgHidden)).map(p => ({ id: p.id, title: p.title, text: p.text, href: p.href, done: p.done(s) }));
  return { steps, next: steps.findIndex(x => !x.done), doneN: steps.filter(x => x.done).length };
}
