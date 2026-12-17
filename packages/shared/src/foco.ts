/* Meu foco (docs/specs/meu-foco.md): George quer melhorar só em duas frentes,
   (1) se vigiar e o olhar (holofote, "fui descoberto") e (2) confiança, ansiedade e estoicismo.
   Com o foco ligado, o app sugere só o que é dessas frentes. Nada é apagado: é só um filtro. */
import type { Content, ModuleId } from "./types";

/** Módulos das tarefas sugeridas: A atenção/olhar, B atenção plena (ansiedade), C experimentos, F estoicismo. */
export const FOCUS_MODULES: ModuleId[] = ["A", "B", "C", "F"];
/** Lições ligadas às duas frentes (as outras ficam em Praticar, só não aparecem como ideia do dia). */
export const FOCUS_LESSONS = ["l1", "l2", "l3", "l4", "l5", "l6", "l8", "l9", "l13", "l14", "l15"];
/** Trilhas das duas frentes. */
export const FOCUS_TRAILS = ["olhar-livre", "sair-do-modo-vigia", "sair-da-cabeca"];

/** O conteúdo como o foco vê: tarefas dos módulos do foco e desafios da escada; lições do foco; todos os textos estoicos. */
export function focusContent(content: Content): Content {
  return {
    ...content,
    activities: content.activities.filter(a => FOCUS_MODULES.includes(a.module) || a.challenge),
    lessons: content.lessons.filter(l => FOCUS_LESSONS.includes(l.id))
  };
}
