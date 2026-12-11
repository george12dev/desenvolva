"use client";
/* Guia pelos NPCs: a conversa de agora (com "!" ou "?"), o diário de missões e o aviso do Início.
   As regras estão em packages/shared/src/guide.ts. Aqui ficam a tela e a memória do guia, que mora
   neste aparelho (localStorage). Nada aqui dá ou tira XP. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { dayKey, dayPlan, EMPTY_GUIDE, guideDay, guideDayPin, guideMarks, guideNow, ITEM_BY_ID, MENTOR_BY_ID, questLog, type GuideAction, type GuideMemory, type GuideTalk, type QuestLogEntry } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "./app-context";
import { ClassChoice } from "./character";
import { ThoughtSheet } from "./bestiary";
import { ActivitySheet } from "./sheets";
import { ItemIcon, MentorSprite } from "./pixel";
import { useWindows } from "./windows";
import { Bar, Icon } from "./ui";

/* ---------- memória do guia (por pessoa, neste aparelho) ---------- */
const subs = new Set<() => void>();
const cache = new Map<string, { raw: string | null; v: GuideMemory }>();
const keyOf = (uid: string) => `desenvolva:guia:${uid}`;
function read(uid: string): GuideMemory {
  let raw: string | null = null;
  try { raw = localStorage.getItem(keyOf(uid)); } catch { /* sem armazenamento */ }
  const c = cache.get(uid);
  if (c && c.raw === raw) return c.v;
  let v: GuideMemory = EMPTY_GUIDE;
  try { if (raw) { const p = JSON.parse(raw); v = { seen: p.seen ?? [], heard: p.heard ?? [], later: p.later ?? {}, allWindows: !!p.allWindows, day: p.day }; } } catch { /* cópia inválida */ }
  cache.set(uid, { raw, v });
  return v;
}
function write(uid: string, f: (m: GuideMemory) => GuideMemory) {
  const v = f(read(uid));
  try { localStorage.setItem(keyOf(uid), JSON.stringify(v)); } catch { cache.set(uid, { raw: null, v }); }
  subs.forEach(fn => fn());
}
const subscribe = (fn: () => void) => { subs.add(fn); const on = (e: StorageEvent) => { if (e.key?.startsWith("desenvolva:guia:")) fn(); }; window.addEventListener("storage", on); return () => { subs.delete(fn); window.removeEventListener("storage", on); }; };

/** Memória do guia, a conversa de agora, os marcadores e as ações para mudar a memória. */
export function useGuide() {
  const { state } = useApp();
  const uid = state.profile.id || "local";
  const mem = useSyncExternalStore(subscribe, () => read(uid), () => EMPTY_GUIDE);
  const today = dayKey(Date.now(), state.profile.timezone);
  const add = (k: "seen" | "heard", id: string) => write(uid, m => m[k].includes(id) ? m : { ...m, [k]: [...m[k], id] });
  return {
    mem, today,
    now: guideNow(state, mem, today),
    marks: guideMarks(state, mem, today),
    log: questLog(state, mem, today),
    /** a conversa de NPC da meta de hoje (fixa no dia); planDone: o resto da meta já está completo */
    day: (planDone: boolean) => guideDay(state, mem, today, planDone),
    /** guarda a conversa de agora como item do dia (ou "nenhuma", se a meta já estava completa) */
    pinDay: (planDone: boolean) => write(uid, m => { const p = guideDayPin(state, m, today, planDone); return p ? { ...m, day: p } : m; }),
    seen: (id: string) => add("seen", id),
    heard: (id: string) => add("heard", id),
    later: (id: string) => write(uid, m => ({ ...m, later: { ...m.later, [id]: today } })),
    setAllWindows: (v: boolean) => write(uid, m => ({ ...m, allWindows: v }))
  };
}

/* ---------- conversa ---------- */
/** Executa o botão principal de uma conversa. */
function useRunAction() {
  const { sheet, closeSheet, run } = useApp();
  const { show } = useWindows();
  const router = useRouter();
  return async (a: GuideAction): Promise<void> => {
    switch (a.k) {
      case "accept": { const m = MENTOR_BY_ID[a.mentor]; await run(api(`/rpg/quests/${m.id}`, { method: "POST" }), `Missão de ${m.name} aceita.`); return; }
      case "activity": sheet(<ActivitySheet id={a.id} />); return;
      case "thought": sheet(<ThoughtSheet />); return;
      case "class": sheet(<ClassChoice />); return;
      case "win": closeSheet(); show(a.win); return;
      case "go": closeSheet(); router.push(a.href); return;
      case "today": closeSheet(); router.push("/"); return;
      case "claim": case "ok": return;
    }
  };
}

/** Janela de conversa do NPC, como nos RPGs clássicos: retrato, nome, uma fala por vez e um botão no fim. */
export function NpcTalk({ talk }: { talk: GuideTalk }) {
  const { closeSheet, sheet } = useApp();
  const g = useGuide();
  const runAction = useRunAction();
  const [i, setI] = useState(0);
  const [claimed, setClaimed] = useState(false);
  const last = i >= talk.lines.length - 1;
  const intro = talk.id.startsWith("intro:") ? talk.id.slice(6) : null;
  const reward = ITEM_BY_ID[talk.npc.reward];
  const go = async () => {
    if (talk.action.k === "claim") { g.heard(talk.npc.id); setClaimed(true); return; }
    if (intro) g.seen(intro);
    await runAction(talk.action);
    if (talk.action.k === "accept") sheet(<CurrentTalk />); // já mostra a primeira tarefa
  };
  const later = () => { g.later(talk.id); closeSheet(); };
  return (
    <div className="npctalk" data-talk={talk.id}>
      <div className="row npc-head">
        <span className="npc-face"><MentorSprite m={talk.npc} size={72} />{talk.mark && <span className={`npc-mark ${talk.mark === "?" ? "q" : ""}`} aria-hidden>{talk.mark}</span>}</span>
        <div><p className="xs mut">{talk.npc.role}</p><h2>{talk.npc.name}</h2></div>
      </div>
      {claimed ? <>
        <div className="npc-say"><p>Aqui está. Foi você quem fez por merecer.</p></div>
        <div className="note row" style={{ alignItems: "center", margin: "12px 0" }}>
          {reward && <ItemIcon slot={reward.slot} color={reward.color} size={40} />}
          <span className="sm">Você recebeu <b>{reward?.name ?? "um item"}</b>. Já está na sua Mochila.</span>
        </div>
        <ClaimNext />
      </> : <>
        <div className="npc-say" aria-live="polite"><p>{talk.lines[i]}</p>
          {talk.lines.length > 1 && <span className="xs dim npc-pg">{i + 1} / {talk.lines.length}</span>}</div>
        {!last ? <button className="btn pri full" onClick={() => setI(i + 1)}>Continuar <Icon n="arrow" /></button> : <>
          <button className="btn pri full" onClick={go}>{talk.actionLabel}</button>
          <div className="row between wrap" style={{ marginTop: 8 }}>
            {talk.canDefer ? <button className="link sm" onClick={later}>Agora não</button> : <span />}
            {intro && <button className="link sm" onClick={() => { g.seen(intro); closeSheet(); }}>Já sei usar</button>}
            {!intro && talk.stage !== "livre" && <MissionLink id={talk.npc.id} />}
          </div>
        </>}
        <p className="xs dim" style={{ marginTop: 10 }}>{talk.stage === "falar" ? "Sem prazo. Dá para aceitar depois, ou nunca." : talk.stage === "fazer" ? "A tarefa conta sozinha quando você registrar a prática." : "Nada aqui é obrigatório. Você pode explorar o app por conta própria."}</p>
      </>}
    </div>
  );
}

/** A conversa de agora, sempre atualizada (usada logo depois de aceitar uma missão). */
function CurrentTalk() {
  const { now } = useGuide();
  return now ? <NpcTalk key={now.id + now.stage} talk={now} /> : null;
}

/** Depois de receber: a próxima conversa, se houver (sem precisar fechar e procurar). */
function ClaimNext() {
  const { sheet, closeSheet } = useApp();
  const { now } = useGuide();
  if (!now || now.stage === "livre") return <button className="btn full" onClick={closeSheet}>Até mais</button>;
  return <button className="btn pri full" onClick={() => sheet(<NpcTalk talk={now} />)}>{now.npc.name}{now.mark ? ` (${now.mark})` : ""}: próxima conversa</button>;
}

function MissionLink({ id }: { id: string }) {
  const { sheet } = useApp();
  return <button className="link sm" onClick={async () => { const { MentorSheet } = await import("./world"); sheet(<MentorSheet id={id} />); }}>Ver todas as tarefas</button>;
}

/** O que acontece ao tocar num NPC na cena: a conversa pendente dele, se houver; senão, a ficha de missões. */
export function useNpcClick() {
  const { sheet, state } = useApp();
  const g = useGuide();
  return (id: string) => {
    const t = g.now && g.now.npc.id === id ? g.now : null;
    const back = Object.keys(state.rpg.quests).includes(id) && g.marks[id] === "?" ? g.log.find(e => e.mentor.id === id) : null;
    if (t) return sheet(<NpcTalk talk={t} />);
    if (back) return sheet(<NpcTalk talk={{ id: `missao:${id}`, npc: back.mentor, mark: "?", stage: "voltar", lines: [back.mentor.farewell], action: { k: "claim", mentor: id }, actionLabel: "Receber a recompensa", pointer: "", canDefer: false }} />);
    import("./world").then(({ MentorSheet }) => sheet(<MentorSheet id={id} />));
  };
}

/* ---------- Início: quem procurar ---------- */
/** Aviso curto abaixo da meta de hoje: qual NPC procurar e por quê. Leva ao Mapa, onde o NPC está com "!". */
export function GuidePointer() {
  const { sheet, state, content } = useApp();
  const g = useGuide();
  const { now } = g;
  const plan = dayPlan(state, content);
  const day = g.day(plan.length > 0 && plan.every(x => x.done));
  const { show } = useWindows();
  if (!now || now.stage === "livre") return null;
  if (day && !day.done && day.talk.id === now.id) return null; // já está na meta de hoje
  return (
    <div className="card flat guideptr" data-testid="guide-pointer" style={{ marginTop: 14 }}>
      <span className="npc-face sm"><MentorSprite m={now.npc} size={48} />{now.mark && <span className={`npc-mark ${now.mark === "?" ? "q" : ""}`} aria-hidden>{now.mark}</span>}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="xs mut">Depois da meta, se quiser</p>
        <b>{now.pointer}</b>
      </div>
      <div className="stack" style={{ gap: 6, alignItems: "flex-end" }}>
        <button className="btn sm pri" onClick={() => sheet(<NpcTalk talk={now} />)}>Falar</button>
        <button className="link xs" onClick={() => show("mapa")}>Ver no mapa</button>
      </div>
    </div>
  );
}

/** Cartão do topo do Mapa: a conversa de agora, em uma linha, com o botão para falar. */
export function GuideCard() {
  const { sheet } = useApp();
  const { now } = useGuide();
  if (!now) return null;
  return (
    <div className="card glow guidecard" data-testid="guide-card">
      <span className="npc-face"><MentorSprite m={now.npc} size={56} />{now.mark && <span className={`npc-mark ${now.mark === "?" ? "q" : ""}`} aria-hidden>{now.mark}</span>}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p className="xs mut">{now.stage === "livre" ? "Nada novo agora" : now.mark === "?" ? "Volte para receber" : now.stage === "fazer" ? "Tarefa em andamento" : "Fale com"} · {now.npc.name}</p>
        <p className="sm">“{now.lines[0]}”</p>
      </div>
      <button className="btn sm pri" onClick={() => sheet(<NpcTalk talk={now} />)}>{now.stage === "livre" ? "Ouvir" : "Falar"}</button>
    </div>
  );
}

/* ---------- diário de missões ---------- */
const STAGES = [["falar", "Falar"], ["fazer", "Fazer"], ["voltar", "Voltar"], ["feito", "Recebida"]] as const;
const STAGE_I: Record<QuestLogEntry["stage"], number> = { falar: 0, fazer: 1, voltar: 2, feito: 3 };

/** Diário de missões: cada missão aceita (e a oferta de agora) com a etapa em que está. */
export function QuestLog({ compact }: { compact?: boolean }) {
  const { sheet } = useApp();
  const { log } = useGuide();
  const npcClick = useNpcClick();
  const list = compact ? log.filter(e => e.stage !== "feito") : log;
  if (!list.length) return null;
  return (
    <section aria-labelledby="diario-t">
      <h2 id="diario-t" className="sec-t" style={{ margin: "22px 0 10px" }}>Diário de missões</h2>
      <div className="quests">{list.map(e => {
        const reward = ITEM_BY_ID[e.reward];
        const cur = STAGE_I[e.stage];
        return (
          <button key={e.mentor.id} className={`quest st-${e.stage}`} onClick={() => e.stage === "feito" ? import("./world").then(({ MentorSheet }) => sheet(<MentorSheet id={e.mentor.id} />)) : npcClick(e.mentor.id)}>
            <span className="face"><MentorSprite m={e.mentor} size={44} />{(e.stage === "falar" || e.stage === "voltar") && <span className={`npc-mark ${e.stage === "voltar" ? "q" : ""}`} aria-hidden>{e.stage === "voltar" ? "?" : "!"}</span>}</span>
            <span className="tx">
              <span className="xs mut">{e.mentor.name}</span>
              <b>{e.stage === "falar" ? "Falar e aceitar a missão" : e.stage === "voltar" ? "Voltar e receber a recompensa" : e.stage === "feito" ? "Missão concluída" : e.task!.title}</b>
              {e.task && <span className="sm mut">{e.task.text}</span>}
              {e.task && <span className="prog"><Bar pct={(e.task.have / e.task.need) * 100} color="var(--teal)" /><span className="xs mut">{e.task.have} / {e.task.need}</span></span>}
              <span className="qsteps" aria-label={`Etapa: ${STAGES[cur][1]}`}>{STAGES.map(([k, l], i) => <span key={k} className={i < cur ? "ok" : i === cur ? "now" : ""}>{i < cur ? <Icon n="check" /> : null}{l}</span>)}</span>
              {reward && e.stage !== "feito" && <span className="xs gold">Recompensa: {reward.name}</span>}
            </span>
          </button>
        );
      })}</div>
      <p className="xs dim" style={{ marginTop: 8 }}>Missão parada não expira nem perde progresso. <Link className="link" href="/jornada/?win=missoes">Todos os mentores</Link></p>
    </section>
  );
}
