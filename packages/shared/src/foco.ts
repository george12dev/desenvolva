/* Meu foco (docs/specs/meu-foco.md e docs/specs/foco-autoestima.md): o foco principal é autoestima e confiança.
   O olhar e o se vigiar viram subfoco: ficam na trilha "Olhar livre em 4 semanas", no Kit e na escada,
   quando a pessoa escolhe, e não aparecem sozinhos como tarefa ou ideia do dia (pensar demais no olhar
   deixa a pessoa menos natural). Nada é apagado: é só um filtro. */
import type { Content, ModuleId } from "./types";

/** Módulos das tarefas sugeridas: B atenção plena, C experimentos, D autoestima, E coragem, F estoicismo,
    G falar o que precisa, I autocompaixão. Sem A (olhar e se vigiar). */
export const FOCUS_MODULES: ModuleId[] = ["B", "C", "D", "E", "F", "G", "I"];
/** Lições da ideia do dia (as do olhar, l1–l6, ficam na trilha e em Praticar). */
export const FOCUS_LESSONS = ["l7", "l8", "l9", "l10", "l11", "l12", "l13", "l14", "l15"];
/** Trilhas do foco: a do olhar fica primeiro, porque é lá que o olhar é trabalhado. */
export const FOCUS_TRAILS = ["olhar-livre", "ser-mais-gentil-comigo", "sair-da-cabeca", "sair-do-modo-vigia"];

/** O conteúdo como o foco vê: tarefas dos módulos do foco (mais `keep`, ex.: o desafio escolhido hoje na escada);
    lições do foco; todos os textos estoicos. */
export function focusContent(content: Content, keep: string[] = []): Content {
  return {
    ...content,
    activities: content.activities.filter(a => FOCUS_MODULES.includes(a.module) || keep.includes(a.id)),
    lessons: content.lessons.filter(l => FOCUS_LESSONS.includes(l.id))
  };
}
