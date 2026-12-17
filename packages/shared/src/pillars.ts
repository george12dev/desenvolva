/* Os três pilares do Desenvolva (docs/specs/tres-pilares.md). São a forma única de organizar o app:
   cada tarefa, lição e trilha pertence a um pilar ou é "apoio" (serve aos três).
   O experimento não é pilar: é o motor que roda nos três. Só código, nada no banco. */
import type { Content, ModuleId } from "./types";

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

/* ---------- pilares escolhidos (docs/specs/pilares-escolhidos.md) ---------- */

/** Frase da confiança realista: agir não espera a sensação chegar. */
export const ACT_LINE = "Você não precisa se sentir confiante para agir.";
export const PILLAR_IDS: PillarId[] = PILLARS.map(p => p.id);
/** Quem ainda não escolheu: o mesmo que o antigo "Meu foco" ligado (autoestima e confiança). */
export const DEFAULT_PILLARS: PillarId[] = ["confianca", "consigo"];
/** Apoio que entra nas sugestões com qualquer pilar: atenção plena, experimentos e estoicismo.
    Corpo e sono (H) e valores (J) ficam em Praticar, como já era no "Meu foco". */
export const SUGGEST_SUPPORT: ModuleId[] = ["B", "C", "F"];

/** Os pilares valendo: os salvos; sem escolha, os de antes ("Meu foco" desligado neste aparelho = os três). */
export function chosenPillars(saved: readonly string[] | null | undefined, focusOff = false): PillarId[] {
  const ok = (saved ?? []).filter((x): x is PillarId => (PILLAR_IDS as string[]).includes(x));
  if (ok.length) return PILLAR_IDS.filter(p => ok.includes(p));
  return focusOff ? [...PILLAR_IDS] : [...DEFAULT_PILLARS];
}

/** O conteúdo que o Hoje sugere: tarefas e lições dos pilares escolhidos mais o apoio.
    `keep` mantém ids fora disso (ex.: o desafio escolhido hoje na escada). Praticar continua mostrando tudo. */
export function pillarContent(content: Content, pillars: readonly PillarId[], keep: string[] = []): Content {
  const inPillar = (p: PillarId | null) => p !== null && pillars.includes(p);
  return {
    ...content,
    activities: content.activities.filter(a => inPillar(pillarOfModule(a.module)) || SUGGEST_SUPPORT.includes(a.module) || keep.includes(a.id)),
    lessons: content.lessons.filter(l => { const p = pillarOfLesson(l.id); return p === null || inPillar(p); })
  };
}

/** Ordem das trilhas: "Olhar livre em 4 semanas" primeiro (decisão de George em 17/12: o olhar se trabalha na trilha),
    depois as dos pilares escolhidos, depois as outras (cada grupo na ordem original). */
export const trailRank = (id: string, pillars: readonly PillarId[]): number => {
  if (id === "olhar-livre") return 0;
  const p = pillarOfTrail(id);
  return p && pillars.includes(p) ? 1 : 2;
};

/** Quantas ações reais em cada pilar (docs/specs/evolucao-por-pilar.md): tarefas e desafios feitos do pilar, e
    experimentos que vieram de um desafio do pilar. Só soma; não mede ansiedade nem cobra frequência. */
export function pillarActions(
  s: { completions: { activityId: string }[]; experiments: { status: string; activityId?: string | null }[] },
  content: Pick<Content, "activities">
): Record<PillarId, number> {
  const mod = new Map(content.activities.map(a => [a.id, a.module]));
  const out: Record<PillarId, number> = { liberdade: 0, confianca: 0, consigo: 0 };
  const add = (id: string | null | undefined) => { const m = id ? mod.get(id) : undefined; const p = m ? pillarOfModule(m) : null; if (p) out[p]++; };
  for (const c of s.completions) add(c.activityId);
  for (const e of s.experiments) if (e.status === "concluido") add(e.activityId);
  return out;
}
