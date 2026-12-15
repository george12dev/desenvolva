/* Kit: "O que está acontecendo agora?" (spec docs/specs/kit-o-que-acontece.md).
   Poucas respostas do dia a dia, cada uma um atalho para uma situação e UMA técnica que já existem no Kit.
   Sem lista nova de categorias. Nada aqui mexe em XP. */

export interface KitNow {
  id: string;
  /** Como a pessoa diria, em primeira pessoa. */
  title: string;
  hint: string;
  /** Situação do Kit (id de KIT_SITUATIONS) com os passos e as outras técnicas. */
  situation?: string;
  /** Técnica recomendada (id de SKILLS); precisa estar na situação. */
  skill?: string;
  /** O que fazer já, em uma frase (vai acima de "Fazer agora"). */
  doNow?: string;
  /** Abre um caminho próprio em vez de uma situação. */
  path?: "rumination" | "vigia";
}

export const KIT_NOW: KitNow[] = [
  { id: "disparou", title: "Meu coração disparou", hint: "A ansiedade subiu: tremendo, suando, ficando vermelho.", situation: "corpo", skill: "ancora", doNow: "Solte o ar mais devagar do que puxou, três vezes. Pode ser aí mesmo." },
  { id: "travei", title: "Travei, deu branco", hint: "Não sei o que dizer e o silêncio parece enorme.", situation: "branco", skill: "pergunta", doNow: "Volte à última coisa que a pessoa disse e pergunte: “e como foi isso?”" },
  // guia de 1 minuto: se vigiar e achar que estão olhando são a mesma resposta (limite de 6 na primeira tela)
  { id: "olhando", title: "Estou me vigiando, sinto que me olham", hint: "Checando o lugar, tenso, falando baixo, cuidando de como pareço.", path: "vigia" },
  { id: "daqui", title: "Daqui a pouco tenho algo difícil", hint: "Conversa, reunião, ligação, festa, entrevista.", situation: "compromisso", skill: "dicotomia", doNow: "Pergunte: “o que disso depende de mim?” e faça só essa parte." },
  { id: "remoendo", title: "Não paro de pensar numa coisa", hint: "Estou remoendo: a cabeça fica girando no mesmo assunto.", path: "rumination" }
];

/** As respostas mais tocadas neste aparelho primeiro; empate mantém a ordem da lista. */
export function orderKitNow(counts: Record<string, number>): KitNow[] {
  return KIT_NOW.map((k, i) => ({ k, i, n: counts[k.id] ?? 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .map(x => x.k);
}
