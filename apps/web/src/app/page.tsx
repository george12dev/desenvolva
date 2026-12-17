"use client";
/* Hoje (docs/specs/hoje-tres-portas.md): "O que você quer fazer agora?" com 3 portas (situação, desafio, momento difícil),
   "Como foi?" quando há experimento planejado e uma sugestão só (o passo da trilha ou o próximo passo).
   O RPG fica em Personagem; humor e quinzena ficam discretos, embaixo. Nada é perdido em dias sem prática. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { activeTrail, comeback, dayKey, dayPlan, isChallenge, type NextStep as Step, pickNextStep, practicedToday, TRAILS } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { NewExperiment } from "@/components/lab";
import { MindPlayer } from "@/components/mind";
import { LadderSheet } from "@/components/ladder";
import { unlockSound } from "@/lib/voice";
import { StepSheet } from "@/components/world";
import { ActivitySheet } from "@/components/sheets";
import { SkillHint } from "@/components/skill-hint";
import { KitSheet } from "@/components/kit";
import { CheckinCard } from "@/components/checkin";
import { MoodButton } from "@/components/mood";
import { QualityCard } from "@/components/quality";
import { TodayTrail } from "@/components/trails";
import { DIFF, Diff, Icon } from "@/components/ui";
import { track } from "@/lib/usage";
import { usePillars, usePillarContent } from "@/components/focus";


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

/** Experimento planejado que já pode ser feito (sem data, ou com a data de hoje ou antes): o mais recente. */
function useDueExperiment() {
  const { state } = useApp();
  const today = dayKey(Date.now(), state.profile.timezone);
  return [...state.experiments].filter(e => e.status === "planejado" && (!e.planDay || e.planDay <= today)).sort((a, b) => b.ts - a.ts)[0] ?? null;
}

/** "Como foi?": o experimento planejado volta para o topo do Hoje até você contar como foi (docs/specs/hoje-tres-portas.md). */
function HowWasIt() {
  const { sheet } = useApp();
  const e = useDueExperiment();
  if (!e) return null;
  return (
    <div className="card glow howwas" data-testid="how-was-it">
      <p className="xs mut"><Icon n="flask" /> Seu experimento</p>
      <h2>Como foi?</h2>
      <p className="mut">{e.situation}: {e.tryBehavior}</p>
      <div className="row wrap">
        <button className="btn pri" onClick={() => { track("hoje:como-foi"); sheet(<NewExperiment existing={e} />); }}>Contar como foi</button>
        <span className="xs dim">Sem prazo. Se ainda não fez, ele espera aqui.</span>
      </div>
    </div>
  );
}

/** As 3 portas: o que a pessoa pode fazer agora, sem ler nada antes. */
function Doors() {
  const { sheet } = useApp();
  const door = (id: "situacao" | "desafio" | "kit", icon: string, title: string, sub: string, open: () => void, testid: string) => (
    <button key={id} className="door" data-testid={testid} onClick={() => { track(`hoje:porta:${id}`); open(); }}>
      <span className="ic"><Icon n={icon} /></span>
      <span className="tx"><b>{title}</b><span className="sm mut">{sub}</span></span>
      <Icon n="arrow" />
    </button>
  );
  return (
    <div className="doors" data-testid="doors" role="group" aria-label="O que você quer fazer agora?">
      {door("situacao", "flask", "Tenho uma situação pela frente", "Experimente algo diferente e veja o que acontece.", () => sheet(<NewExperiment />), "door-situation")}
      {door("desafio", "step", "Quero um desafio", "Um passo do seu tamanho, na vida real.", () => sheet(<LadderSheet />), "prefer-challenge")}
      {door("kit", "wave", "Momento difícil", "Uma técnica curta para agora.", () => sheet(<KitSheet />), "kit-button")}
    </div>
  );
}

/** Uma sugestão só: o passo da sua trilha ou o próximo passo (sem o experimento planejado, que já está em "Como foi?"). */
function Suggestion() {
  const { state, content: all0, ACT, run, sheet } = useApp();
  const content = usePillarContent(all0);
  const openStep = useOpenStep();
  const [choice, setChoice] = useDayChoice(dayKey(Date.now(), state.profile.timezone));
  const trail = activeTrail(state, TRAILS);
  const base = { ...state, experiments: state.experiments.filter(e => e.status !== "planejado") };
  const { step, total } = pickNextStep(base, content);
  if (choice === "rest") return (
    <div className="card flat" data-testid="day-rest">
      <p className="sm">Dia encerrado. Bom descanso. Amanhã aparece uma nova sugestão, e nada se perde se você não vier.</p>
      <button className="link sm" style={{ alignSelf: "flex-start" }} onClick={() => setChoice(null)}>Mudei de ideia</button>
    </div>
  );
  const a = step && (step.kind === "quest" || step.kind === "activity") ? ACT[step.id] : null;
  return (
    <>
      {trail && <TodayTrail t={trail} />}
      {!trail && step && <div className="card next" data-tour="mission" data-kind={step.kind} data-id={`${step.id}:${step.step ?? ""}`}>
        {step.why === "picked" && <p className="xs mut">Seu desafio de hoje</p>}
        <h2>{step.title}</h2>
        {a && <p className="mut">{a.desc}</p>}
        {a && <div className="meta"><span className="chip"><Icon n="clock" />{a.dur} min</span><span className="chip"><Diff d={a.diff} /> {DIFF[a.diff]}</span></div>}
        <details className="daymore"><summary className="link sm">Por que esta?</summary><span className="sm why" data-testid="next-why"><Icon n="spark" /> {step.reason}</span><SkillHint kind={step.kind} id={step.id} /></details>
        <div className="row wrap">
          <button className="btn pri" onClick={() => { track("hoje:sugestao"); openStep(step); }}>{stepLabel(step)}</button>
          {total > 1 && <button className="link sm" onClick={() => { track("hoje:outra-sugestao"); run(api("/me/reroll", { method: "POST" })); }}><Icon n="shuffle" /> Outra sugestão</button>}
          {a && isChallenge(content, a.id) && <button className="link sm" data-testid="suggest-as-experiment" onClick={() => sheet(<NewExperiment activity={a} />)}><Icon n="flask" /> Fazer como experimento</button>}
        </div>
      </div>}
      <div className="row between wrap" style={{ marginTop: 10 }}>
        <Link className="link sm" href="/treinar/" onClick={() => track("hoje:escolher-outra")}>Escolher outra coisa</Link>
        {practicedToday(state) > 0 && <button className="link sm" onClick={() => setChoice("rest")}><Icon n="check" /> Parar por hoje</button>}
      </div>
    </>
  );
}

/* Hoje (docs/specs/hoje-tres-portas.md): uma pergunta, 3 portas, "Como foi?" quando há experimento planejado
   e uma sugestão só. O RPG (nível, personagem, NPCs) fica em Personagem; humor e quinzena, discretos, embaixo. */
function Home() {
  const { state, content } = useApp();
  const [pillars] = usePillars();
  const h = new Date().getHours();
  const greet = h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const [cbSeen, setCbSeen] = useComebackSeen(dayKey(Date.now(), state.profile.timezone));
  const back = !!comeback(state) && !cbSeen;
  return (
    <div className="home">
      <div className="page-h fade-in"><h1>{greet}{state.profile.name ? `, ${state.profile.name}` : ""}.</h1><p>O que você quer fazer agora?</p></div>
      {back && <Comeback onFull={setCbSeen} />}
      {!back && <HowWasIt />}
      <Doors />
      {!back && <><h2 className="sec-t">Ou siga uma sugestão</h2><Suggestion /></>}
      {!back && pillars.includes("consigo") && <QualityCard />}
      {!back && <CheckinCard />}
      {!back && <MoodButton />}
      <p className="principle" style={{ margin: "26px 0 8px" }}>{content.principle}</p>
    </div>
  );
}

export default function Page() { return <Shell><Home /></Shell>; }
