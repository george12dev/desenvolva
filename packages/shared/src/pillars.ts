/* Os três pilares do Desenvolva (docs/specs/tres-pilares.md). São a forma única de organizar o app:
   cada tarefa, lição e trilha pertence a um pilar ou é "apoio" (serve aos três).
   O experimento não é pilar: é o motor que roda nos três. Só código, nada no banco. */
import type { ModuleId } from "./types";

export type PillarId = "liberdade" | "confianca" | "consigo";

export interface Pillar { id: PillarId; n: 1 | 2 | 3; name: string; short: string; line: string }

/** O posicionamento do app, em uma frase. */
export const TAGLINE = "Menos preocupação. Mais vida.";

export const PILLARS: Pillar[] = [
  { id: "liberdade", n: 1, name: "Liberdade para ser você", short: "Liberdade", line: "Pensar menos em como você está sendo visto." },
  { id: "confianca", n: 2, name: "Confiança e espontaneidade", short: "Confiança", line: "Agir mais, sem ensaiar tanto." },
  { id: "consigo", n: 3, name: "Relação consigo mesmo", short: "Consigo", line: "Se cobrar menos e se tratar melhor." }
];

/** Pilar de cada módulo de tarefas. `null` = apoio (atenção plena, experimentos, estoicismo, corpo e sono, valores). */
export const MODULE_PILLAR: Record<ModuleId, PillarId | null> = {
  A: "liberdade", // olhar e se vigiar
  B: null, // atenção plena
  C: null, // experimentos: o motor dos três
  D: "consigo", // autoestima
  E: "confianca", // coragem e espontaneidade
  F: null, // estoicismo
  G: "confianca", // comunicação
  H: null, // corpo e sono
  I: "consigo", // autocompaixão
  J: null // valores e propósito
};

/** Lições com pilar; as outras são apoio. */
export const LESSON_PILLAR: Record<string, PillarId> = {
  l1: "liberdade", l2: "liberdade", l3: "liberdade", l4: "liberdade", l5: "liberdade", l6: "liberdade", l14: "liberdade",
  l13: "confianca",
  l10: "consigo", l11: "consigo", l12: "consigo"
};

/** Trilhas com pilar; as outras são apoio. */
export const TRAIL_PILLAR: Record<string, PillarId> = {
  "olhar-livre": "liberdade", "sair-do-modo-vigia": "liberdade", "sair-da-cabeca": "liberdade",
  "puxar-conversa": "confianca", "falar-em-grupo": "confianca",
  "ser-mais-gentil-comigo": "consigo"
};

export const pillarOfModule = (m: ModuleId): PillarId | null => MODULE_PILLAR[m] ?? null;
export const pillarOfActivity = (a: { module: ModuleId }): PillarId | null => pillarOfModule(a.module);
export const pillarOfLesson = (id: string): PillarId | null => LESSON_PILLAR[id] ?? null;
export const pillarOfTrail = (id: string): PillarId | null => TRAIL_PILLAR[id] ?? null;
export const pillarById = (id: PillarId): Pillar => PILLARS.find(p => p.id === id)!;
