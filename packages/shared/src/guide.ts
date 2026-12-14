/* Guia da jornada: os NPCs dizem o que fazer agora, um de cada vez, como num RPG clássico.
   Responde "com quem eu falo agora, e o que ele quer?". O guia principal é a Instrutora Nina enquanto você é
   Aprendiz e o mestre da sua classe depois; outros mentores apresentam partes do app (Biblioteca, Laboratório...).

   - Uma missão de NPC passa por quatro etapas, como num diário de missões: falar com ele ("!"), aceitar,
     fazer as tarefas e voltar para receber a recompensa ("?"). O item já é seu quando a tarefa termina;
     voltar é só o momento de ouvir a despedida e ver o que ganhou.
   - Apresentações (Biblioteca, Laboratório, Habilidades...) somem quando você já usou a parte ou disse
     que já sabe usar. Nada fica bloqueado: o resto do app continua acessível de qualquer jeito.
   - "Agora não" guarda a conversa até amanhã e passa para a seguinte. Nada aqui dá ou tira XP, e os
     textos não cobram (há teste para isso).

   A memória do guia (`GuideMemory`: o que já foi visto, ouvido ou adiado) fica no aparelho. */
import { charInfo } from "./rpg";
import { MENTOR_BY_ID, mentorsFor, questStatus, type Mentor, type QuestCond } from "./rpg-world";
import type { UserState } from "./types";

export interface GuideMemory {
  /** apresentações vistas ou dispensadas ("já sei usar") */
  seen: string[];
  /** missões cuja recompensa já foi recebida (despedida ouvida) */
  heard: string[];
  /** conversas adiadas: id → dia (AAAA-MM-DD) em que foram adiadas */
  later: Record<string, string>;
  /** mostrar todas as janelas na barra, sem esperar um NPC apresentar */
  allWindows?: boolean;
  /** a conversa de NPC que entrou na meta de hoje (fixa até o dia virar) */
  day?: GuideDayPin;
}

/** Conversa de NPC guardada como item da meta do dia: qual era e em que ponto estava quando entrou. */
export interface GuideDayPin {
  date: string;
  /** vazio: a meta de hoje já estava completa quando a conversa apareceu, então ela fica de fora */
  id: string; sig: string; title: string;
  /** 2: guardado já sabendo se a meta estava completa (os de antes não sabiam) */
  v?: 2;
}
export const EMPTY_GUIDE: GuideMemory = { seen: [], heard: [], later: {} };

export type GuideAction =
  | { k: "accept"; mentor: string }
  | { k: "claim"; mentor: string }
  | { k: "win"; win: GuideWin }
  | { k: "go"; href: string }
  | { k: "activity"; id: string }
  | { k: "thought" }
  | { k: "class" }
  | { k: "today" }
  | { k: "ok" };

export type GuideWin = "mochila" | "equipamento" | "habilidades" | "bestiario" | "missoes" | "mapa";
/** Etapas de uma missão de NPC, na ordem do diário. */
export type QuestStage = "falar" | "fazer" | "voltar" | "feito";

export interface GuideTalk {
  id: string;
  npc: Mentor;
  /** "!" = conversa nova, "?" = voltar para receber; nada = tarefa em andamento ou nada novo */
  mark: "!" | "?" | null;
  stage: QuestStage | "apresentar" | "livre";
  /** falas curtas, uma por tela */
  lines: string[];
  /** botão principal (a última fala) */
  action: GuideAction;
  actionLabel: string;
  /** frase curta para o Início: o que procurar */
  pointer: string;
  /** apresentações e tarefas podem ser adiadas para amanhã */
  canDefer: boolean;
}

type Ctx = { s: UserState; mem: GuideMemory; today: string };
const n = (o: object | undefined) => Object.keys(o ?? {}).length;

/** O que abre cada tipo de tarefa de missão. */
export function taskAction(c: QuestCond): { action: GuideAction; label: string } {
  switch (c.k) {
    case "act": return c.ids?.length ? { action: { k: "activity", id: c.ids[0] }, label: "Ver a missão" } : { action: { k: "today" }, label: "Ver a meta de hoje" };
    case "mind": return { action: { k: "go", href: "/treinar/?tab=mindfulness" }, label: "Ir para atenção plena" };
    case "expPlanned": case "expDone": return { action: { k: "go", href: "/laboratorio/" }, label: "Abrir o Laboratório" };
    case "read": return { action: { k: "go", href: "/biblioteca/" }, label: "Abrir a Biblioteca" };
    case "thought": return { action: { k: "thought" }, label: "Registrar um pensamento" };
    case "journal": case "inv": return { action: { k: "go", href: "/treinar/?tab=autoestima" }, label: "Abrir autoestima" };
    case "bossStep": return { action: { k: "win", win: "missoes" }, label: "Ver os chefes" };
  }
}

/** Uma missão de NPC no ponto em que está (falar, fazer, voltar ou feita). */
export function chainTalk({ s, mem }: Ctx, m: Mentor): GuideTalk {
  const st = questStatus(s, m, s.rpg.quests[m.id]);
  const where = m.kind ? "no Campo de Treino" : "no Mapa";
  const base = { id: `missao:${m.id}`, npc: m };
  if (!st.started) return { ...base, mark: "!", stage: "falar", lines: [m.intro, `São ${m.quests.length} tarefas curtas, sem prazo. A primeira é “${m.quests[0].title}”.`],
    action: { k: "accept", mentor: m.id }, actionLabel: "Aceitar a missão", pointer: `Fale com ${m.name} ${where}`, canDefer: true };
  if (!st.done) {
    const q = m.quests[st.step], p = st.progress[st.step], t = taskAction(q.cond);
    const count = p.need > 1 ? ` (${Math.min(p.have, p.need)} de ${p.need})` : "";
    return { ...base, mark: null, stage: "fazer", lines: [`Tarefa ${st.step + 1} de ${m.quests.length}: ${q.title}${count}. ${q.text}`, "Quando você fizer, a tarefa se marca sozinha. Pode ser no seu ritmo."],
      action: t.action, actionLabel: t.label, pointer: `Tarefa de ${m.name}: ${q.title}`, canDefer: true };
  }
  if (!mem.heard.includes(m.id)) return { ...base, mark: "?", stage: "voltar", lines: [m.farewell],
    action: { k: "claim", mentor: m.id }, actionLabel: "Receber a recompensa", pointer: `Volte a ${m.name} para receber a recompensa`, canDefer: false };
  return { ...base, mark: null, stage: "feito", lines: [m.farewell], action: { k: "ok" }, actionLabel: "Até mais", pointer: "", canDefer: false };
}

interface Intro { id: string; npc: string; lines: string[]; action: GuideAction; label: string; pointer: string; done: (s: UserState) => boolean; when?: (s: UserState) => boolean }

/** Apresentações, na ordem. Cada uma some quando você já usou a parte do app ou disse que já sabe usar. */
export const INTROS: Intro[] = [
  { id: "trilhas", npc: "guia", lines: ["Agora que você conhece o básico, que tal um caminho com começo, meio e fim?", "Uma trilha leva você a um objetivo real, como puxar conversa, em passos pequenos. Sem prazo, e dá para pausar quando quiser."],
    action: { k: "go", href: "/mapa/#trilhas" }, label: "Ver as trilhas", pointer: "conhecer as trilhas", done: s => Object.keys(s.trails ?? {}).length > 0,
    when: s => questStatus(s, MENTOR_BY_ID.nina, s.rpg.quests.nina).done },
  { id: "habilidades", npc: "guia", lines: ["Montei um kit de bolso para você.", "São técnicas curtas para antes, durante e depois de uma situação difícil. Abra quando precisar; não precisa decorar nem desbloquear nada."],
    action: { k: "win", win: "habilidades" }, label: "Abrir o Kit de bolso", pointer: "conhecer o Kit de bolso", done: () => false, when: s => s.completions.length + s.mindfulness.length > 0 },
  { id: "biblioteca", npc: "epicteto", lines: ["Algumas coisas dependem de nós, outras não. Entender o porquê ajuda a praticar.", "Na Biblioteca há ideias de poucos minutos. Leia uma quando der vontade."],
    action: { k: "go", href: "/biblioteca/" }, label: "Abrir a Biblioteca", pointer: "conhecer a Biblioteca", done: s => n(s.reads) > 0 },
  { id: "estima", npc: "seneca", lines: ["Aqui a gente cuida do jardim com atenção, não com cobrança.", "No diário de autoestima você anota algo que fez ou valoriza, sem julgamento."],
    action: { k: "go", href: "/treinar/?tab=autoestima" }, label: "Abrir autoestima", pointer: "conhecer o diário de autoestima", done: s => s.journal.length + s.inventory.length > 0 },
  { id: "laboratorio", npc: "rui", lines: ["O medo diz o que vai acontecer. Dá para testar se ele acerta.", "No Laboratório você escolhe uma situação, anota o que acha que vai acontecer e depois vê o que aconteceu de verdade."],
    action: { k: "go", href: "/laboratorio/" }, label: "Abrir o Laboratório", pointer: "conhecer o Laboratório", done: s => s.experiments.length > 0 },
  { id: "classe", npc: "guia", lines: ["Você terminou o tempo de Aprendiz. Hora de escolher um caminho.", "Toda classe pode praticar tudo; a classe muda a história e o visual. Dá para refazer a escolha uma vez em 7 dias."],
    action: { k: "class" }, label: "Escolher minha classe", pointer: "escolher sua classe", done: s => charInfo(s).cls.tier > 0, when: s => charInfo(s).canAdvance },
  { id: "chefe", npc: "marco", lines: ["Vista do alto, a maior parte do que nos aflige fica pequena.", "Quando se sentir pronto, escolha uma situação real que você evita e divida em degraus. Sem pressa, e dá para deixar de lado quando quiser."],
    action: { k: "win", win: "missoes" }, label: "Ver os chefes", pointer: "conhecer os chefes", done: s => s.rpg.bosses.length > 0, when: s => charInfo(s).cls.tier > 0 }
];

/** O guia principal: Nina enquanto Aprendiz, o mestre da classe depois. */
export function mainGuide(s: UserState): Mentor {
  const { training, master } = mentorsFor(charInfo(s).cls);
  return master ?? training;
}

const introTalk = (s: UserState, x: Intro): GuideTalk => {
  const npc = x.npc === "guia" ? mainGuide(s) : MENTOR_BY_ID[x.npc];
  return { id: `intro:${x.id}`, npc, mark: "!", stage: "apresentar", lines: x.lines, action: x.action, actionLabel: x.label, pointer: `${npc.name} quer te mostrar: ${x.pointer}`, canDefer: true };
};

/** Todas as conversas pendentes, na ordem do guia (a primeira é a de agora). */
export function guideQueue(s: UserState, mem: GuideMemory, today: string): GuideTalk[] {
  if (s.profile.rpgHidden) return [];
  const ctx: Ctx = { s, mem, today };
  const c = charInfo(s);
  const { training, master } = mentorsFor(c.cls);
  const regional = MENTOR_BY_ID[Object.values(MENTOR_BY_ID).find(m => !m.kind && m.region === c.cls.region)?.id ?? "lia"];
  const deferred = (id: string) => mem.later[id] === today;
  const out: GuideTalk[] = [];
  // 1) voltar para receber: qualquer missão terminada e ainda não recebida vem primeiro
  for (const id of Object.keys(s.rpg.quests)) { const m = MENTOR_BY_ID[id]; if (m) { const t = chainTalk(ctx, m); if (t.stage === "voltar") out.push(t); } }
  // 2) a ordem do guia: Nina, apresentações, mentor da região, mestre da classe, chefe
  const I = (id: string) => INTROS.find(x => x.id === id)!;
  // as trilhas substituem as missões em cadeia: mentores de região e mestres de classe só aparecem para quem já aceitou
  const started = (m: Mentor | null) => (m && s.rpg.quests[m.id] ? [m] : []);
  const order: (Mentor | Intro)[] = [training, I("trilhas"), I("habilidades"), I("biblioteca"), ...started(regional), I("estima"), I("laboratorio"), I("classe"), ...started(master), I("chefe")];
  // A tarefa em andamento do guia principal segura o tutorial (um passo de cada vez); as de outros mentores
  // vão para o fim, para não travar as apresentações. "Agora não" adia qualquer uma até amanhã.
  const tail: GuideTalk[] = [];
  for (const x of order) {
    if ("quests" in x) {
      const t = chainTalk(ctx, x);
      if (deferred(t.id)) continue;
      if (t.stage === "falar" || (t.stage === "fazer" && (x === training || x === master))) out.push(t);
      else if (t.stage === "fazer") tail.push(t);
      continue;
    }
    if (mem.seen.includes(x.id) || x.done(s) || (x.when && !x.when(s)) || deferred(`intro:${x.id}`)) continue;
    out.push(introTalk(s, x));
  }
  return [...out, ...tail];
}

/** A conversa de agora. Sem nada novo, o guia principal lembra da meta de hoje. */
export function guideNow(s: UserState, mem: GuideMemory, today: string): GuideTalk | null {
  if (s.profile.rpgHidden) return null;
  const q = guideQueue(s, mem, today);
  if (q.length) return q[0];
  const npc = mainGuide(s);
  return { id: "livre", npc, mark: null, stage: "livre", lines: ["Por agora, é só seguir a meta de hoje, no seu ritmo.", "Quando eu ou outro mentor tivermos novidade, vai aparecer um ! em cima da cabeça."],
    action: { k: "today" }, actionLabel: "Ver a meta de hoje", pointer: "", canDefer: false };
}

/** NPCs com marcador agora (para desenhar "!" e "?" em cima da cabeça). Um "!" de cada vez (o da conversa
    de agora), mais um "?" em quem tem recompensa para entregar. */
export function guideMarks(s: UserState, mem: GuideMemory, today: string): Record<string, "!" | "?"> {
  const out: Record<string, "!" | "?"> = {};
  const q = guideQueue(s, mem, today);
  for (const t of q) if (t.mark === "?") out[t.npc.id] = "?";
  if (q[0]?.mark === "!" && !out[q[0].npc.id]) out[q[0].npc.id] = "!";
  return out;
}

export interface QuestLogEntry { mentor: Mentor; stage: QuestStage; step: number; task?: { title: string; text: string; have: number; need: number }; reward: string }

/** Diário de missões: as missões aceitas (e a oferta de agora), com a etapa de cada uma. As já recebidas vão para o fim. */
export function questLog(s: UserState, mem: GuideMemory, today: string): QuestLogEntry[] {
  const now = guideNow(s, mem, today);
  const ids = Object.keys(s.rpg.quests).filter(id => MENTOR_BY_ID[id]);
  if (now?.stage === "falar" && !ids.includes(now.npc.id)) ids.unshift(now.npc.id);
  const rank: Record<QuestStage, number> = { voltar: 0, fazer: 1, falar: 2, feito: 3 };
  return ids.map(id => {
    const m = MENTOR_BY_ID[id];
    const st = questStatus(s, m, s.rpg.quests[id]);
    const t = chainTalk({ s, mem, today }, m);
    const q = st.started && !st.done ? m.quests[st.step] : null;
    return { mentor: m, stage: t.stage as QuestStage, step: st.step, reward: m.reward, task: q ? { title: q.title, text: q.text, have: Math.min(st.progress[st.step].have, st.progress[st.step].need), need: st.progress[st.step].need } : undefined };
  }).sort((a, b) => rank[a.stage] - rank[b.stage]);
}

/** Janelas que aparecem na barra: as que um NPC já apresentou ou que você já usou. As outras seguem
    abrindo pelo atalho de teclado e pela Jornada, e "Todas as janelas" mostra todas de uma vez. */
export function shownWindows(s: UserState, mem: GuideMemory): GuideWin[] {
  if (mem.allWindows) return ["habilidades", "bestiario", "missoes", "mapa"];
  const nina = questStatus(s, MENTOR_BY_ID.nina, s.rpg.quests.nina);
  const out: GuideWin[] = [];
  // o Kit de bolso fica sempre à mão: é para o momento difícil, que não espera apresentação
  out.push("habilidades");
  if (s.rpg.thoughts.length > 0 || (nina.started && (nina.done || nina.step >= 2))) out.push("bestiario");
  out.push("missoes", "mapa");
  return out;
}

/* ---------- a conversa do NPC como item da meta de hoje ---------- */
/** Reconstrói uma conversa pelo id (missão de um mentor ou apresentação), no ponto em que está agora. */
export function talkById(s: UserState, mem: GuideMemory, today: string, id: string): GuideTalk | null {
  if (id.startsWith("missao:")) { const m = MENTOR_BY_ID[id.slice(7)]; return m ? chainTalk({ s, mem, today }, m) : null; }
  if (id.startsWith("intro:")) { const x = INTROS.find(i => i.id === id.slice(6)); return x ? introTalk(s, x) : null; }
  return null;
}

/** Em que ponto uma conversa está. Qualquer avanço (aceitar, um passo da tarefa, receber, abrir a parte
    apresentada) muda a assinatura, e isso marca o item do dia como feito. */
function talkSig(s: UserState, mem: GuideMemory, t: GuideTalk): string {
  if (t.id.startsWith("intro:")) { const x = INTROS.find(i => i.id === t.id.slice(6)); return x && (mem.seen.includes(x.id) || x.done(s)) ? "feito" : "aberta"; }
  const st = questStatus(s, t.npc, s.rpg.quests[t.npc.id]);
  const have = st.started && !st.done ? st.progress[st.step].have : 0;
  return `${t.stage}:${st.step}:${have}`;
}

export interface GuideDayItem { talk: GuideTalk; title: string; done: boolean; pin: GuideDayPin }

/** O item "conversa com o NPC" da meta de hoje. É a conversa de agora no primeiro momento do dia e fica
    fixa até o dia virar, para a lista não mudar enquanto você marca. Conta como feito com qualquer avanço
    nela; o que vier depois aparece como extra no aviso "quem procurar". Sem nada pendente, não há item. */
export function guideDay(s: UserState, mem: GuideMemory, today: string, planDone = false): GuideDayItem | null {
  if (s.profile.rpgHidden) return null;
  const p = mem.day?.date === today ? mem.day : null;
  if (p) {
    if (!p.id) return null;
    const t = talkById(s, mem, today, p.id);
    if (t) {
      const done = talkSig(s, mem, t) !== p.sig;
      // guardado antes desta regra: se o resto da meta está completo, a conversa não reabre a meta
      if (!p.v && planDone && !done) return null;
      return { talk: t, title: p.title, done, pin: p };
    }
  }
  const now = guideNow(s, mem, today);
  if (!now || now.stage === "livre") return null;
  // meta de hoje já completa: a conversa não entra nela (aparece só como extra em "quem procurar")
  if (planDone) return null;
  return { talk: now, title: now.pointer, done: false, pin: { date: today, id: now.id, sig: talkSig(s, mem, now), title: now.pointer, v: 2 } };
}

/** O que guardar como item do dia: a conversa de agora, ou "nenhuma" quando a meta já estava completa. */
export function guideDayPin(s: UserState, mem: GuideMemory, today: string, planDone: boolean): GuideDayPin | null {
  if (mem.day?.date === today) return null;
  if (planDone) return { date: today, id: "", sig: "", title: "", v: 2 };
  return guideDay(s, mem, today)?.pin ?? null;
}
