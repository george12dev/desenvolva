/* "Baixar meu diário": monta o conteúdo do PDF a partir dos registros da pessoa.
   Só organiza o que ela escreveu, para ler ou levar à terapia. Sem XP, níveis ou itens,
   e sem notas de "melhora": o diário mostra o que foi vivido, não uma avaliação. */
import { CHECKIN_QUESTION } from "./checkin";
import { MONSTER_BY_ID } from "./rpg-monsters";
import type { Content, UserState } from "./types";

export interface DiaryEntry { ts: number; title: string; lines: [label: string, text: string][] }
export interface DiarySection { id: string; title: string; intro: string; entries: DiaryEntry[] }
export interface Diary { title: string; who: string; period: string; generated: string; note: string; sections: DiarySection[] }

export const DIARY_PERIODS = [
  { id: "30", label: "Últimos 30 dias", days: 30 },
  { id: "90", label: "Últimos 3 meses", days: 90 },
  { id: "tudo", label: "Tudo", days: 0 }
] as const;
export type DiaryPeriod = typeof DIARY_PERIODS[number]["id"];

const HAPPENED: Record<string, string> = { nao: "Não aconteceu", parcial: "Aconteceu em parte", sim: "Aconteceu", incerto: "Não sei dizer" };
const KIND: Record<string, string> = { visao: "Pensei de outro jeito", acao: "Fiz mesmo assim", nada: "Nem aconteceu" };

export function diaryDate(ts: number, timezone?: string, withTime = false): string {
  const o: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) };
  try { return new Intl.DateTimeFormat("pt-BR", { ...o, timeZone: timezone || undefined }).format(ts); }
  catch { return new Intl.DateTimeFormat("pt-BR", o).format(ts); }
}

export function buildDiary(s: UserState, content: Content, period: DiaryPeriod, now = Date.now()): Diary {
  const days = DIARY_PERIODS.find(p => p.id === period)?.days ?? 0;
  const from = days ? now - days * 864e5 : 0;
  const tz = s.profile.timezone;
  const inRange = (ts: number) => ts >= from && ts <= now;
  const sorted = <T extends { ts: number }>(xs: T[]) => xs.filter(x => inRange(x.ts)).sort((a, b) => a.ts - b.ts);
  const has = (t: string | null | undefined): t is string => !!t && t.trim().length > 0;
  const keep = (lines: [string, string | null | undefined][]) => lines.filter((l): l is [string, string] => has(l[1]));
  const act = Object.fromEntries(content.activities.map(a => [a.id, a.name]));
  const practice = Object.fromEntries(content.practices.map(p => [p.id, p.name]));
  const cat = Object.fromEntries(content.inventoryCats.map(c => [c.id, c.label]));

  const sections: DiarySection[] = [
    { id: "quinzena", title: "Pergunta da quinzena", intro: `${CHECKIN_QUESTION} De 0 (nada) a 10 (muito), pela impressão geral.`,
      entries: sorted(s.checkins ?? []).map(c => ({ ts: c.ts, title: `${c.score} de 10`, lines: [] })) },
    { id: "pensamentos", title: "Pensamentos registrados", intro: "Pensamentos difíceis que apareceram e como você respondeu a eles.",
      entries: sorted(s.rpg.thoughts).map(t => ({ ts: t.ts, title: MONSTER_BY_ID[t.monsterId] ? `${MONSTER_BY_ID[t.monsterId]!.name} (${MONSTER_BY_ID[t.monsterId]!.pattern.toLowerCase()})` : "Pensamento",
        lines: keep([["Pensamento", t.thought], [t.kind === "nada" ? "O que percebi" : "Como respondi", t.response], ["Resposta", KIND[t.kind]]]) })) },
    { id: "experimentos", title: "Experimentos", intro: "O que você previa antes de uma situação e o que aconteceu de fato.",
      entries: sorted(s.experiments).map(e => ({ ts: e.ts, title: e.situation || "Experimento",
        lines: keep([
          ["Previsão", e.prediction],
          ["Quanto acreditava antes", e.useBelief && e.beliefBefore != null ? `${e.beliefBefore}%` : ""],
          ["Comportamentos de segurança", e.safety.join("; ")],
          ["O que experimentei", e.tryBehavior],
          ["Plano", e.plan],
          ["Situação", e.status === "planejado" ? "Planejado, ainda sem resultado" : ""],
          ["O que aconteceu de fato", e.facts],
          ["Interpretações", e.interp],
          ["A previsão aconteceu?", e.happened ? HAPPENED[e.happened] : ""],
          ["Quanto acreditava depois", e.useBelief && e.beliefAfter != null && e.status === "concluido" ? `${e.beliefAfter}%` : ""],
          ["Aprendizado", e.learning]
        ]) })) },
    { id: "chefes", title: "Situações enfrentadas em degraus", intro: "Situações reais que você escolheu enfrentar aos poucos.",
      entries: sorted(s.rpg.bosses).map(b => ({ ts: b.ts, title: b.title,
        lines: [...b.steps.map((st, i): [string, string] => [`Degrau ${i + 1}`, `${st.text}${st.doneTs ? ` (feito em ${diaryDate(st.doneTs, tz)})` : ""}`]),
          ...(b.defeatedTs ? [["Concluída em", diaryDate(b.defeatedTs, tz)] as [string, string]] : [])] })) },
    { id: "diario", title: "Diário e reflexões", intro: "O que você escreveu no diário. As notas de 0 a 10 são registro seu, não avaliação.",
      entries: sorted(s.journal).map(j => ({ ts: j.ts, title: j.kind === "reflexao" && has(j.prompt) ? j.prompt : "Diário",
        lines: keep([["Texto", j.text], ["Autoestima (0 a 10)", j.selfEsteem != null ? String(j.selfEsteem) : ""], ["Confiança (0 a 10)", j.confidence != null ? String(j.confidence) : ""]]) })) },
    { id: "aprendizados", title: "Aprendizados das tarefas", intro: "Notas que você deixou ao concluir tarefas e práticas.",
      entries: [
        ...s.completions.filter(c => has(c.note)).map(c => ({ ts: c.ts, title: act[c.activityId] ?? "Tarefa", lines: [["Nota", c.note]] as [string, string][] })),
        ...s.mindfulness.filter(m => has(m.note)).map(m => ({ ts: m.ts, title: `Atenção plena: ${practice[m.practiceId] ?? "prática"}`, lines: [["Nota", m.note]] as [string, string][] })),
        ...s.readingNotes.filter(r => has(r.text)).map(r => ({ ts: r.ts, title: `Leitura: ${s.books.find(b => b.id === r.bookId)?.title ?? "livro"}`, lines: [["Nota", r.text]] as [string, string][] }))
      ].filter(e => inRange(e.ts)).sort((a, b) => a.ts - b.ts) },
    { id: "valor", title: "Inventário de Valor", intro: "Qualidades, atitudes e momentos que você reconheceu em si.",
      entries: sorted(s.inventory).map(i => ({ ts: i.ts, title: cat[i.category] ?? "Item", lines: [["", i.text]] as [string, string][] })) }
  ];

  return {
    title: "Meu diário",
    who: s.profile.name || "",
    period: days ? `${diaryDate(from, tz)} a ${diaryDate(now, tz)}` : `Até ${diaryDate(now, tz)}`,
    generated: diaryDate(now, tz, true),
    note: "Registros feitos no DESENVOLVA, para ler ou levar a quem acompanha você. O app é uma ferramenta de prática e não substitui terapia.",
    sections: sections.filter(x => x.entries.length > 0)
  };
}

/** Versão em texto simples (também usada nos testes). */
export function diaryText(d: Diary, timezone?: string): string {
  const out = [d.title, d.who, d.period, d.note, ""];
  for (const sec of d.sections) {
    out.push(sec.title.toUpperCase(), sec.intro, "");
    for (const e of sec.entries) {
      out.push(`${diaryDate(e.ts, timezone)} · ${e.title}`);
      for (const [l, t] of e.lines) out.push(l ? `  ${l}: ${t}` : `  ${t}`);
      out.push("");
    }
  }
  return out.join("\n");
}
