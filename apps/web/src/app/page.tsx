"use client";
/* Início: o checklist "Seu dia" (uma tarefa, a conversa do NPC, uma pausa e a ideia do dia), que se marca sozinho.
   Um item feito já conta. Com itens faltando, o título aponta o próximo e "parar por hoje" fica à mão; com tudo
   feito, duas saídas que valem o mesmo: "mais uma tarefa" (mostra a próxima sugestão) ou "parar por hoje". O resto fica recolhido em "Ver mais". */
import Link from "next/link";
import { useEffect, useState } from "react";
import { activeTrail, appPath, KIT_SITUATIONS, TRAILS, TRAIL_KEY, trailStatus, comeback, dayKey, dayPlan, levelInfo, MENTORS, pickNextStep, practicedToday, xpAmount, type DayItem, type GuideTalk, type NextStep as Step } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { NewExperiment } from "@/components/lab";
import { MindPlayer } from "@/components/mind";
import { LadderSheet } from "@/components/ladder";
import { unlockSound } from "@/lib/voice";
import { StepSheet } from "@/components/world";
import { CharStrip } from "@/components/character";
import { MentorSprite } from "@/components/pixel";
import { ActivitySheet, LessonSheet, StoicSheet } from "@/components/sheets";
import { GuidePointer, NpcTalk, useGuide } from "@/components/guide";
import { SkillHint } from "@/components/skill-hint";
import { ReminderInvite } from "@/components/reminders";
import { KitSheet } from "@/components/kit";
import { CheckinCard } from "@/components/checkin";
import { MoodButton } from "@/components/mood";
import { QualityCard } from "@/components/quality";
import { TrainNow } from "@/components/areas";
import { TodayTrail, useOpenTrailStep } from "@/components/trails";
import { Bar, DIFF, Diff, Feed, feed, Icon, SkillIcon } from "@/components/ui";
import { track } from "@/lib/usage";
import { useFocus, useFocusContent } from "@/components/focus";


const stepLabel = (step: Step) => step.kind === "experiment" ? "Registrar agora" : step.kind === "quest" ? "Continuar" : step.kind === "boss" ? "Ver o degrau" : "Começar";

/** Abre a folha certa para um passo sugerido (experimento, degrau, prática ou missão). */
function useOpenStep() {
  const { state, sheet } = useApp();
  return (step: Step) => {
    const planned = step.kind === "experiment" ? state.experiments.find(e => e.id === step.id) : null;
    const boss = step.kind === "boss" ? state.rpg.bosses.find(b => b.id === step.id) : null;
    if (planned) sheet(<NewExperiment existing={planned} />);
    else if (boss && step.step != null) sheet(<StepSheet boss={boss} index={step.step} />);
    else if (step.kind === "mind") { unlockSound(); sheet(<MindPlayer id={step.id} mins={5} />); }
    else sheet(<ActivitySheet id={step.id} />);
  };
}

function NextStep({ extra, onRest }: { extra?: boolean; onRest?: () => void }) {
  const { state, content, SK, ACT, run } = useApp();
  const openStep = useOpenStep();
  const { step, total } = pickNextStep(state, content);
  if (!step) return <div className="card next" data-tour="mission"><p className="mut">Nenhuma sugestão agora. Explore em <Link href="/treinar/">Praticar</Link>.</p></div>;
  const a = step.kind === "quest" || step.kind === "activity" ? ACT[step.id] : null;
  const planned = step.kind === "experiment" ? state.experiments.find(e => e.id === step.id) : null;
  const open = () => openStep(step);
  const label = stepLabel(step);
  const skill = a ? SK[a.skills[0]] : step.kind === "mind" ? SK.mindful : null;
  return (
    <div className="card glow next" data-tour="mission" data-kind={step.kind} data-id={`${step.id}:${step.step ?? ""}`}>
      <p className="xs mut">{extra ? "Mais uma, se quiser" : "Seu próximo passo"}</p>
      <div className="row" style={{ alignItems: "flex-start" }}>
        {skill && <SkillIcon skill={skill} />}
        <div style={{ flex: 1 }}>
          <h2>{step.title}</h2>
          {planned ? <p className="mut">{planned.situation}</p> : a ? <p className="mut">{a.desc}</p> : null}
        </div>
      </div>
      <p className="sm why" data-testid="next-why"><Icon n="spark" /> {step.reason}</p>
      <SkillHint kind={step.kind} id={step.id} />
      {a && <div className="meta"><span className="chip"><Icon n="clock" />{a.dur} min</span><span className="chip"><Diff d={a.diff} /> {DIFF[a.diff]}</span></div>}
      <button className="btn pri big" onClick={open}>{label}</button>
      <div className="row between wrap">
        {total > 1 ? <button className="link sm" onClick={() => run(api("/me/reroll", { method: "POST" }))}><Icon n="shuffle" /> Outra sugestão</button> : <span />}
        <Link className="link sm" href="/treinar/">Escolher outra coisa</Link>
      </div>
      {extra && onRest ? <button className="link sm" style={{ alignSelf: "flex-start" }} onClick={onRest}><Icon n="check" /> Parar por hoje</button>
        : <p className="xs dim">Sem obrigação. Fazer, trocar ou deixar para depois são escolhas igualmente válidas.</p>}
    </div>
  );
}

type DayChoice = "more" | "rest" | null;
/** Escolha do dia ("mais uma" ou "parar por hoje"), guardada só neste aparelho e só até o dia virar. */
function useDayChoice(day: string): [DayChoice, (c: DayChoice) => void] {
  const key = `desenvolva:dia:${day}`;
  const [choice, setChoice] = useState<DayChoice>(null);
  useEffect(() => { try { const v = localStorage.getItem(key); setChoice(v === "more" || v === "rest" ? v : null); } catch { setChoice(null); } }, [key]);
  const set = (c: DayChoice) => {
    setChoice(c);
    if (c) track(c === "more" ? "hoje:mais-uma" : "hoje:parar");
    // parar por hoje: o servidor também não manda mais lembretes neste dia
    if (c === "rest") api("/reminder/rest", { method: "POST" }).catch(() => { /* sem conexão: só o lembrete pode chegar */ });
    try { if (c) localStorage.setItem(key, c); else localStorage.removeItem(key); } catch { /* sem armazenamento: vale só nesta visita */ } };
  return [choice, set];
}

/** Item da meta: os do plano do dia e, com o RPG visível, a conversa com o NPC (a mesma do Mapa). */
type Row = DayItem | { kind: "npc"; id: string; title: string; done: boolean; talk: GuideTalk };
const KIND_LABEL: Record<Row["kind"], string> = { mission: "Tarefa", trail: "Trilha", npc: "Conversa", mind: "Pausa de atenção plena", idea: "Ideia do dia" };
const KIND_ICON: Record<Row["kind"], string> = { mission: "target", trail: "compass", npc: "user", mind: "wave", idea: "book" };

/** Quem "entrega" a missão: o mentor da região ligada à habilidade principal dela (ou à região do chefe). */
function useGiver(step: Step | undefined) {
  const { state, content, ACT } = useApp();
  if (!step || state.profile.rpgHidden) return null;
  const a = step.kind === "quest" || step.kind === "activity" ? ACT[step.id] : null;
  const regionId = step.kind === "boss" ? state.rpg.bosses.find(b => b.id === step.id)?.region : content.regions.find(r => r.skill === a?.skills[0])?.id;
  const region = content.regions.find(r => r.id === regionId);
  const mentor = region && MENTORS.find(m => m.region === region.id && !m.kind);
  return mentor ? { mentor, region, xp: a ? xpAmount(state, a.type, content) : null } : null;
}

/** Meta de hoje (checklist "Seu dia"). Os itens se marcam sozinhos quando você registra a prática. */
function Today() {
  const { state, content: all0, ACT, sheet, run } = useApp();
  const content = useFocusContent(all0);
  const [focus] = useFocus();
  const openStep = useOpenStep();
  const openTrail = useOpenTrailStep();
  const now = Date.now();
  const guide = useGuide();
  const plan = dayPlan(state, content, now);
  // a conversa com o NPC entra logo depois da missão e fica fixa até o dia virar
  // se a meta (missão, pausa, ideia) já estava completa, a conversa fica de fora: meta concluída não reabre
  const planDone = plan.length > 0 && plan.every(x => x.done);
  const gd = guide.day(planDone);
  // com uma trilha na meta, ela é o caminho: a conversa do NPC fica só no aviso "quem procurar" (meta curta)
  const hasTrail = plan.some(x => x.kind === "trail");
  const npc: Row | null = gd && !hasTrail && !focus ? { kind: "npc", id: gd.talk.id, title: gd.title, done: gd.done, talk: gd.talk } : null;
  const items: Row[] = npc ? [...plan.slice(0, 1), npc, ...plan.slice(1)] : plan;
  const pinDay = guide.pinDay;
  const needPin = !state.profile.rpgHidden && guide.mem.day?.date !== guide.today && (planDone || !!gd);
  useEffect(() => { if (needPin) pinDay(planDone); }, [needPin]); // eslint-disable-line react-hooks/exhaustive-deps
  const doneN = items.filter(x => x.done).length;
  const any = practicedToday(state, now) > 0 || doneN > 0;
  const [choice, setChoice] = useDayChoice(dayKey(now, state.profile.timezone));
  const mission = plan.find(x => x.kind === "mission");
  const all = items.length > 0 && doneN === items.length;
  const next = items.find(x => !x.done);
  const rest = choice === "rest";
  const open = (x: Row) => {
    track(`hoje:item:${x.kind}`);
    if (x.kind === "npc") sheet(<NpcTalk talk={x.talk} />);
    else if (x.kind === "mission" && x.step) openStep(x.step);
    else if (x.kind === "trail" && x.trail) { const t = TRAILS.find(t => t.id === x.trail!.id); if (t) openTrail(t, trailStatus(state, t, state.trails?.[TRAIL_KEY + t.id]).step); }
    else if (x.kind === "mind") { unlockSound(); sheet(<MindPlayer id={x.id} mins={5} />); }
    else if (x.kind === "idea") sheet(x.idea === "stoic" ? <StoicSheet id={x.id} /> : <LessonSheet id={x.id} />);
  };
  const btnLabel = (x: Row) => x.kind === "npc" ? "Falar" : x.kind === "trail" ? "Fazer" : x.kind === "mission" && x.step ? stepLabel(x.step) : x.kind === "mind" ? "Praticar" : "Ler";
  const m = mission && !mission.done ? mission.step : undefined;
  const a = m && (m.kind === "quest" || m.kind === "activity") ? ACT[m.id] : null;
  const giver = useGiver(m);
  if (!plan.length) return <NextStep />;
  return (
    <>
      <div className={`card next day ${rest ? "" : "glow"}`} data-tour="mission" data-state={rest ? "rest" : all ? "all" : any ? "some" : "none"}
        data-kind={m?.kind} data-id={m ? `${m.id}:${m.step ?? ""}` : undefined}>
        <div className="row between"><p className="xs mut">Meta de hoje</p><span className="chip" aria-label={`${doneN} de ${items.length} feitos`}>{doneN} de {items.length}</span></div>
        <Bar pct={(doneN / items.length) * 100} color="var(--teal)" />
        <h2>{rest ? "Dia encerrado. Bom descanso." : all ? "Dia completo." : any && next ? `Já conta. Próximo: o ${items.indexOf(next) + 1}.` : "Hoje, nesta ordem"}</h2>
        <ul className="daylist">
          {items.map((x, i) => (
            <li key={x.kind} className={`${x.done ? "done" : ""} ${!rest && x === next ? "now" : ""}`} data-kind={x.kind}>
              <span className="ck" aria-hidden="true">{x.done ? <Icon n="check" /> : i + 1}</span>
              <div className="tx">{x.kind === "mission" && !x.done && giver
                  ? <span className="xs mut giver"><MentorSprite m={giver.mentor} size={28} /> Tarefa de {giver.mentor.name} · {giver.region.name}</span>
                  : x.kind === "trail" && x.trail ? <span className="xs mut"><Icon n="compass" /> Trilha · {x.trail.name}{x.done ? " · feito" : ""}</span>
                  : x.kind === "npc" ? <span className="xs mut giver"><MentorSprite m={x.talk.npc} size={28} /> Conversa com {x.talk.npc.name}{x.done ? " · feito" : x.talk.mark ? ` (${x.talk.mark})` : ""}</span>
                  : <span className="xs mut"><Icon n={KIND_ICON[x.kind]} /> {KIND_LABEL[x.kind]}{x.done ? " · feito" : ""}</span>}<b>{x.title}</b>
                {x.kind === "mission" && !x.done && a && <span className="meta"><span className="chip"><Icon n="clock" />{a.dur} min</span></span>}</div>
              {!x.done && !rest && <button className={`btn sm ${x === next ? "pri" : ""}`} onClick={() => open(x)}>{btnLabel(x)}</button>}
              {/* o que importa fica à vista (título, tempo, botão); o resto espera um toque em "Detalhes" */}
              {!x.done && !rest && (x.kind === "mission" && x.step || x.kind === "mind" && !state.profile.rpgHidden) && <details className="daymore" data-testid="day-details">
                <summary className="link sm">Detalhes</summary>
                {x.kind === "mission" && x.step && <span className="sm why" data-testid="next-why"><Icon n="spark" /> {x.step.reason}</span>}
                <SkillHint kind={x.kind === "mind" ? "mind" : x.step!.kind} id={x.id} />
                {x.kind === "mission" && a && <span className="meta"><span className="chip"><Diff d={a.diff} /> {DIFF[a.diff]}</span>
                  {giver?.xp ? <span className="chip sel">+{giver.xp} XP</span> : null}</span>}
              </details>}
            </li>
          ))}
        </ul>
        {m && !rest && <div className="row between wrap">
          <button className="link sm" onClick={() => { track("hoje:outra-sugestao"); run(api("/me/reroll", { method: "POST" })); }}><Icon n="shuffle" /> Outra sugestão de tarefa</button>
          <Link className="link sm" href="/treinar/" onClick={() => track("hoje:escolher-outra")}>Escolher outra coisa</Link>
        </div>}
        {/* escada de desafios: troca a tarefa do dia, sem item novo (docs/specs/escada-de-desafios.md) */}
        {mission && !mission.done && !rest && <button className="link sm" data-testid="prefer-challenge" style={{ alignSelf: "flex-start" }} onClick={() => sheet(<LadderSheet />)}>
          <Icon n="step" /> {m?.why === "picked" ? "Trocar de desafio" : "Prefiro um desafio"}</button>}
        {rest ? <>
          <p className="mut sm">Você praticou hoje e escolheu parar. Isso também é cuidar de si. Amanhã aparece uma nova meta, e nada se perde se você não vier.</p>
          <button className="link sm" style={{ alignSelf: "flex-start" }} onClick={() => setChoice("more")}>Mudei de ideia, quero continuar</button>
        </> : choice === "more" && mission?.done ? null : any ? <>
          <p className="sm">{all ? "Tudo feito. Pode parar por aqui, ou fazer mais uma se der vontade." : "Não precisa fazer tudo. Pode seguir a lista ou parar por hoje."}</p>
          <div className="row wrap">
            {/* com itens faltando, a lista é o caminho; "mais uma tarefa" fica discreto para não competir com ela */}
            {mission?.done && all && <button className="btn pri" onClick={() => setChoice("more")}><Icon n="plus" />Mais uma tarefa</button>}
            <button className="btn" onClick={() => setChoice("rest")}><Icon n="check" />Parar por hoje</button>
          </div>
          {mission?.done && !all && <button className="link sm" style={{ alignSelf: "flex-start" }} onClick={() => setChoice("more")}><Icon n="plus" /> Mais uma tarefa</button>}
          <p className="xs dim">As escolhas valem o mesmo. Nada se perde em dias sem prática.</p>
        </> : <p className="xs dim">Comece pelo 1. Se não der tudo, tudo bem: cada item feito já conta, e nada se perde.</p>}
      </div>
      {choice === "more" && mission?.done && <NextStep extra onRest={() => setChoice("rest")} />}
    </>
  );
}

/** "Já vi o recomeço hoje": quem escolhe a meta completa não vê o recomeço de novo no mesmo dia (só neste aparelho). */
function useComebackSeen(day: string): [boolean, () => void] {
  const key = `desenvolva:recomeco:${day}`;
  const [seen, setSeen] = useState(false);
  useEffect(() => { try { setSeen(localStorage.getItem(key) === "1"); } catch { setSeen(false); } }, [key]);
  return [seen, () => { setSeen(true); try { localStorage.setItem(key, "1"); } catch { /* vale só nesta visita */ } }];
}

/** Recomeço sem culpa: depois de uns dias sem registro, a Meta de hoje vira uma versão curta.
    Nada de "você ficou N dias fora", sequência perdida ou lista do que faltou: só uma porta pequena de volta. */
function Comeback({ onFull }: { onFull: () => void }) {
  const { state, content, sheet } = useApp();
  const mind = dayPlan(state, content).find(x => x.kind === "mind")?.id ?? content.practices[0]?.id;
  const short = [...content.activities].filter(a => a.diff === 1 && a.dur <= 5).sort((a, b) => a.dur - b.dur)[0];
  useEffect(() => { track("recomeco:visto"); }, []);
  return (
    <div className="card next glow comeback" data-testid="comeback">
      <p className="xs mut">Recomeço</p>
      <h2>Que bom te ver por aqui.</h2>
      <p className="mut">Não tem nada para pôr em dia. Hoje vale começar pequeno: uma pausa de 2 minutos já conta como dia de prática.</p>
      {mind && <button className="btn pri big" onClick={() => { track("recomeco:pausa"); unlockSound(); sheet(<MindPlayer id={mind} mins={2} />); }}><Icon n="wave" />Pausa de 2 minutos</button>}
      {short && <button className="link sm" style={{ alignSelf: "flex-start", textAlign: "left" }} onClick={() => { track("recomeco:tarefa"); sheet(<ActivitySheet id={short.id} />); }}><Icon n="target" /> Prefiro uma tarefa curta: {short.name} ({short.dur} min)</button>}
      <button className="link sm" style={{ alignSelf: "flex-start" }} onClick={() => { track("recomeco:meta-completa"); onFull(); }}>Ver a meta completa de hoje</button>
      <p className="xs dim">Pausas fazem parte. Tudo o que você já fez continua aqui.</p>
    </div>
  );
}

/** Seu caminho no app: a ordem sugerida para conhecer tudo, um passo por vez. Nada fica bloqueado. */
function AppPath() {
  const { state } = useApp();
  const p = appPath(state);
  if (p.next < 0) return null; // já conhece tudo: o dia a dia é a meta de hoje
  const nx = p.steps[p.next];
  return (
    <div className="card flat apppath" data-testid="app-path" style={{ marginTop: 14 }}>
      <div className="row between"><p className="xs mut">Seu caminho no app</p><span className="chip">{p.doneN} de {p.steps.length}</span></div>
      <div className="row" style={{ alignItems: "center" }}>
        <div style={{ flex: 1, minWidth: 0 }}><p className="xs mut">Próximo para conhecer</p><b>{nx.title}</b><p className="sm mut">{nx.text}</p></div>
        <Link className="btn sm" href={nx.href}>Ir</Link>
      </div>
      <details className="pathall"><summary className="link sm">Ver a ordem completa</summary>
        <ol className="daylist" style={{ marginTop: 10 }}>{p.steps.map((x, i) => (
          <li key={x.id} className={`${x.done ? "done" : ""} ${i === p.next ? "now" : ""}`}>
            <span className="ck" aria-hidden="true">{x.done ? <Icon n="check" /> : i + 1}</span>
            <div className="tx"><b>{x.title}</b><span className="xs mut">{x.text}</span></div>
            {!x.done && <Link className="btn sm" href={x.href}>Ir</Link>}
          </li>))}</ol>
        <p className="xs dim" style={{ marginTop: 8 }}>É só uma ordem sugerida. Pode pular, fazer fora de ordem ou deixar para depois: nada fica bloqueado.</p>
      </details>
    </div>
  );
}

function Home() {
  const { state, content: all0, SK, sheet } = useApp();
  const content = useFocusContent(all0);
  const [focus] = useFocus();
  const L = levelInfo(state, content.levels);
  const h = new Date().getHours();
  const greet = h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const wk = state.xp.filter(t => t.ts > Date.now() - 7 * 864e5 && t.src !== "read");
  const wkActs = new Set(wk.map(t => t.src + t.ref + new Date(t.ts).toDateString())).size;
  const [cbSeen, setCbSeen] = useComebackSeen(dayKey(Date.now(), state.profile.timezone));
  const back = !!comeback(state) && !cbSeen;
  // trilha ativa que ainda não está na meta (ex.: começou hoje): o passo dela fica à vista, no lugar de "O que treinar agora"
  const trail = activeTrail(state, TRAILS);
  const showTrail = !back && !!trail && !dayPlan(state, content).some(x => x.kind === "trail");
  return (
    <div className="home">
      <div className="page-h fade-in"><h1>{greet}{state.profile.name ? `, ${state.profile.name}` : ""}.</h1><p>Uma coisa de cada vez.</p></div>
      {!state.profile.rpgHidden ? <CharStrip /> : <Link className="card flat lvstrip" href="/jornada/" data-tour="level">
        <span className="lvn" style={{ borderColor: L.cur.color, color: L.cur.color }}>{L.n}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="row between"><b>{L.cur.name}</b><span className="sm"><b className="gold">{L.c.xp}</b> <span className="mut">XP</span></span></div>
          <Bar pct={L.pct} color={L.cur.color} />
        </div>
        <Icon n="arrow" />
      </Link>}
      {back ? <Comeback onFull={setCbSeen} /> : <Today />}
      {/* com o foco, autoestima vem antes da trilha (docs/specs/foco-autoestima.md) */}
      {!back && focus && <QualityCard />}
      {showTrail && trail ? <TodayTrail t={trail} /> : !back && !focus && <TrainNow />}
      {!back && !focus && <QualityCard />}
      {!back && <CheckinCard />}
      {!back && <MoodButton />}
      <button className="card flat kitbtn hl" data-testid="kit-button" onClick={() => { track("hoje:kit"); sheet(<KitSheet />); }}>
        <span className="ic"><Icon n="wave" /></span>
        <span className="tx"><b>Momento difícil? Kit de bolso</b><span className="sm mut">Respirar agora ou dicas para {KIT_SITUATIONS.length} situações do dia a dia.</span></span>
        <Icon n="arrow" />
      </button>
      {/* no recomeço, só a porta pequena e o kit: o resto volta depois do primeiro registro */}
      {!back && !focus && (state.profile.rpgHidden ? <AppPath /> : <GuidePointer />)}
      {!back && !focus && <ReminderInvite />}
      {focus && <p className="xs dim" data-testid="focus-note" style={{ marginTop: 14 }}>Meu foco ligado: autoestima e confiança. O olhar fica na sua trilha e no Kit. <Link className="link" href="/perfil/">Mudar no Perfil</Link></p>}
      {!back && !focus && <details className="more">
        <summary>Ver mais</summary>
        <div className="card" style={{ marginTop: 16 }}><div className="hd"><h3>Atividades recentes</h3><Link className="link" href="/evolucao/">Ver evolução</Link></div><Feed items={feed(state.xp, 5)} skills={SK} />
          <p className="xs dim" style={{ marginTop: 10 }}>Nos últimos 7 dias: {wkActs} atividades. Isso é só um retrato, não uma meta.</p></div>
      </details>}
      <p className="principle" style={{ margin: "26px 0 8px" }}>{content.principle}</p>
    </div>
  );
}

export default function Page() { return <Shell><Home /></Shell>; }
