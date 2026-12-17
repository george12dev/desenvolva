"use client";
/* Laboratório: o experimento em dois momentos (antes e depois), contar como foi uma saída e o detalhe do experimento. */
import { useState } from "react";
import { ACT_LINE, dayKey, FEAR_OPTIONS, habitOptions, OUTING_TRY, pastProof, triedSituations, type Activity, type Experiment, type Happened } from "@desenvolva/shared";
import { act, api } from "@/lib/api";
import { useApp } from "./app-context";
import { ago, DIFF, Icon } from "./ui";
import { Confirm } from "./sheets";

export const HAPPENED: Record<string, string> = { nao: "Não aconteceu", parcial: "Aconteceu em parte", sim: "Aconteceu", incerto: "Não sei dizer" };
const QUICK = ["Caminhar no shopping", "Comer em restaurante", "Ir a um show", "Conversa no trabalho", "Fila do mercado", "Academia"];

/** Opções prontas de situação: as 2 últimas que você já testou primeiro, no máximo 6. */
function useQuick() {
  const { state } = useApp();
  const mine = triedSituations(state.experiments, 2);
  return [...mine, ...QUICK.filter(q => !mine.some(m => m.toLowerCase() === q.toLowerCase()))].slice(0, 6);
}

/** "Você já testou isso": o que imaginou e o que aconteceu da última vez na mesma situação (docs/specs/lembrar-das-provas.md). */
function Proof({ situation }: { situation: string }) {
  const { state } = useApp();
  const p = pastProof(state.experiments, situation);
  if (!p) return null;
  const e = p.last;
  return (
    <div className="card flat" data-testid="past-proof" style={{ marginBottom: 12 }}>
      <p className="xs mut"><Icon n="flask" /> Você já testou isso {ago(e.doneTs!)}</p>
      <p className="sm" style={{ marginTop: 6 }}><span className="mut">Você imaginou:</span> {e.prediction}</p>
      <p className="sm"><span className="mut">Aconteceu?</span> {HAPPENED[e.happened]}{e.facts ? `. ${e.facts}` : ""}</p>
      {e.learning && <p className="sm"><span className="mut">Você levou:</span> “{e.learning}”</p>}
      {p.n > 1 && <p className="xs mut" style={{ marginTop: 6 }}>Nas {p.n} vezes, o que você temia aconteceu por inteiro em {p.full}.</p>}
    </div>
  );
}

/** "16/12" a partir de "2026-12-16". */
export const shortDay = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/** Quando vai fazer (opcional). Sem data, o experimento pode aparecer na Meta de hoje; com data, só a partir dela. */
function PlanDay({ value, onChange }: { value: string | null; onChange: (v: string | null) => void }) {
  const { state } = useApp();
  const tz = state.profile.timezone;
  const today = dayKey(Date.now(), tz), tomorrow = dayKey(Date.now() + 864e5, tz);
  return (
    <div style={{ marginTop: 14 }} data-testid="plan-day">
      <p className="sm mut" style={{ marginBottom: 8 }}>Quando você vai fazer? <span className="xs">(opcional)</span></p>
      <div className="chips">
        <button type="button" className={`chip ${!value ? "sel" : ""}`} aria-pressed={!value} onClick={() => onChange(null)}>Sem data</button>
        <button type="button" className={`chip ${value === tomorrow ? "sel" : ""}`} aria-pressed={value === tomorrow} onClick={() => onChange(tomorrow)}>Amanhã</button>
        <input type="date" aria-label="Escolher dia" min={today} value={value ?? ""} onChange={e => onChange(e.target.value || null)} style={{ width: "auto" }} />
      </div>
      <p className="xs dim" style={{ marginTop: 6 }}>{value ? `A Meta de hoje só vai lembrar dele a partir de ${shortDay(value)}.` : "Sem data, ele pode aparecer na Meta de hoje."}</p>
    </div>
  );
}

/** Medos prontos: tocar preenche o campo, que continua editável. */
function Fears({ value, onPick }: { value: string; onPick: (v: string) => void }) {
  return (
    <div className="chips" style={{ marginTop: 10 }} data-testid="fear-options">
      {FEAR_OPTIONS.map(x => <button key={x} type="button" className={`chip ${value === x ? "sel" : ""}`} aria-pressed={value === x} onClick={() => onPick(x)}>{x}</button>)}
    </div>
  );
}

/* Um experimento só, em dois momentos (docs/specs/experimento-dois-momentos.md).
   Antes: situação, o que você acha que vai acontecer, como costuma se proteger, o que vai experimentar.
   Depois: aconteceu?, o que aconteceu de fato, o que você leva. Notas de 0 a 100 e "o que imaginou que pensaram"
   ficam em "Mais detalhes", opcionais. Experimentos antigos (de 10 etapas ou do teste de hábito) abrem aqui também. */
const XSTEPS = [
  { t: "Qual situação real?", h: "Algo que você vai viver em breve, ou que acabou de viver." },
  { t: "O que você acha que vai acontecer?", h: "Toque numa opção ou escreva com suas palavras." },
  { t: "O que você costuma fazer para se proteger?", h: "Coisas que você faz ali para se sentir mais seguro, às vezes sem perceber. Pode pular." },
  { t: "O que você vai experimentar diferente?", h: "Uma coisa só, possível. Pode ser uma versão pequena." },
  { t: "Aconteceu o que você imaginou?", h: "Olhando agora, com calma. Qualquer resposta ajuda." },
  { t: "O que aconteceu de fato?", h: "Só o que deu para ver e ouvir. Opcional." },
  { t: "O que você leva disso?", h: "Uma frase. Ela vira um cartão no seu Kit." }
];
const AFTER = 4;
const TRY_IDEAS = ["Ficar até o fim", "Fazer mesmo assim, mesmo com desconforto", "Prestar atenção no que acontece em volta"];

export function NewExperiment({ existing, situation: again, activity }: { existing?: Experiment; situation?: string; activity?: Activity }) {
  const { content, state, reward, closeSheet } = useApp();
  const quick = useQuick();
  const [step, setStep] = useState(existing ? AFTER : 0);
  const [situation, setSituation] = useState(existing?.situation ?? again ?? activity?.name ?? "");
  const [prediction, setPrediction] = useState(existing?.prediction ?? "");
  const [safety, setSafety] = useState<string[]>(existing?.safety ?? []);
  const [custom, setCustom] = useState("");
  const [tryB, setTryB] = useState(existing?.tryBehavior ?? activity?.goal ?? "");
  const [planDay, setPlanDay] = useState<string | null>(existing?.planDay ?? null);
  const [useBelief, setUseBelief] = useState(existing?.useBelief ?? false);
  const [beliefBefore, setBeliefBefore] = useState(existing?.beliefBefore ?? 60);
  const [beliefAfter, setBeliefAfter] = useState(50);
  const [happened, setHappened] = useState<Happened | "">("");
  const [dropped, setDropped] = useState(false);
  const [facts, setFacts] = useState("");
  const [interp, setInterp] = useState("");
  const [learning, setLearning] = useState("");
  const [busy, setBusy] = useState(false);
  const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  const habits = [...new Set([...habitOptions(state.experiments, content.safetySuggestions), ...safety])];
  const plan = () => ({ situation: situation.trim().slice(0, 200), prediction: prediction.trim(), beliefBefore: useBelief ? beliefBefore : null, useBelief, safety,
    tryBehavior: tryB.trim().slice(0, 300), plan: existing?.plan || tryB.trim(), diff: activity?.diff ?? existing?.diff ?? 1, planDay, activityId: activity?.id ?? null });
  const result = () => ({ facts: facts.trim(), interp: interp.trim(), learning: learning.trim(), happened, beliefAfter: useBelief ? beliefAfter : null, safetyDropped: dropped });
  const doneMsg = learning.trim() ? "Experimento concluído. O que você aprendeu virou um cartão no seu Kit." : "Experimento concluído. Você testou na vida real.";
  const savePlan = async () => { setBusy(true); await reward(act("/experiments", plan()), "Experimento planejado. Volte aqui para contar como foi."); setBusy(false); };
  const finish = async () => {
    setBusy(true);
    if (existing) await reward(act(`/experiments/${existing.id}/result`, result()), doneMsg, { ask: "experimento" });
    else await reward(act("/experiments/complete", { ...plan(), ...result() }), doneMsg, { ask: "experimento" });
    setBusy(false);
  };
  const canNext = [situation.trim(), prediction.trim(), true, tryB.trim(), happened, true, true][step];
  const st = XSTEPS[step];
  const after = step >= AFTER;
  return (
    <div data-testid="experiment">
      <p className="xs mut">{after ? "Depois" : "Antes"} · passo {after ? step - AFTER + 1 : step + 1} de {after ? 3 : 4}</p>
      <div className="wsteps">{XSTEPS.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      <h2>{st.t}</h2>
      <p className="mut sm" style={{ marginBottom: 14 }}>{st.h}</p>
      {activity && step === 0 && <p className="xs mut" style={{ marginBottom: 10 }} data-testid="from-challenge"><Icon n="step" /> Desafio: {activity.name}</p>}

      {step === 0 && <>
        <input type="text" value={situation} onChange={e => setSituation(e.target.value)} placeholder="Ex.: fila do mercado" aria-label="Situação" autoFocus />
        <div className="chips" style={{ marginTop: 10 }}>{quick.map(x => <button key={x} type="button" className="chip" onClick={() => setSituation(x)}>{x}</button>)}</div>
      </>}
      {step === 1 && <>
        <Proof situation={situation} />
        <textarea value={prediction} onChange={e => setPrediction(e.target.value)} placeholder="Ex.: as pessoas vão perceber que estou nervoso." aria-label="O que você acha que vai acontecer" autoFocus />
        <Fears value={prediction} onPick={setPrediction} />
      </>}
      {step === 2 && <>
        <div className="chips">{habits.map(x => <button key={x} type="button" className={`chip ${safety.includes(x) ? "sel" : ""}`} aria-pressed={safety.includes(x)} onClick={() => setSafety(safety.includes(x) ? safety.filter(s => s !== x) : [...safety, x])}>{x}</button>)}</div>
        <div className="row" style={{ marginTop: 12 }}>
          <input type="text" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Outra coisa" aria-label="Outra coisa que você faz" />
          <button type="button" className="btn sm" aria-label="Adicionar" onClick={() => { const v = custom.trim(); if (v && !safety.includes(v)) setSafety([...safety, v]); setCustom(""); }}><Icon n="plus" /></button>
        </div>
      </>}
      {step === 3 && <>
        <input type="text" value={tryB} onChange={e => setTryB(e.target.value)} placeholder="Ex.: deixar o celular no bolso" aria-label="O que você vai experimentar" autoFocus />
        <div className="chips" style={{ marginTop: 10 }} data-testid="try-ideas">
          {[...safety.map(x => "Não " + lower(x)), ...TRY_IDEAS].map(x => <button key={x} type="button" className={`chip ${tryB === x ? "sel" : ""}`} aria-pressed={tryB === x} onClick={() => setTryB(x)}>{x}</button>)}
        </div>
        {!existing && <PlanDay value={planDay} onChange={setPlanDay} />}
        <details className="more" style={{ marginTop: 14 }}><summary className="link sm">Mais detalhes (opcional)</summary>
          <label className="check" style={{ marginTop: 10 }}><input type="checkbox" checked={useBelief} onChange={e => setUseBelief(e.target.checked)} /><span>Dar uma nota de 0 a 100 para o quanto acredito nisso</span></label>
          {useBelief && <label className="f" style={{ marginTop: 10 }}><span>Quanto acredita: <b>{beliefBefore}</b>/100</span><input type="range" min={0} max={100} step={5} value={beliefBefore} onChange={e => setBeliefBefore(+e.target.value)} /></label>}
        </details>
      </>}
      {step === 4 && <>
        <div className="card flat"><p className="xs mut">Você imaginou</p><p style={{ marginTop: 4 }}>{prediction}</p></div>
        <div className="chips" style={{ marginTop: 12 }}>{(Object.entries(HAPPENED) as [Happened, string][]).map(([k, l]) => <button key={k} type="button" className={`chip ${happened === k ? "sel" : ""}`} aria-pressed={happened === k} onClick={() => setHappened(k)}>{k === "parcial" ? "Em parte" : l}</button>)}</div>
        {safety.length > 0 && <label className="check" style={{ marginTop: 14 }}><input type="checkbox" checked={dropped} onChange={e => setDropped(e.target.checked)} /><span>Consegui me proteger menos, mesmo que só um pouco</span></label>}
      </>}
      {step === 5 && <>
        <textarea value={facts} onChange={e => setFacts(e.target.value)} placeholder="Ex.: ninguém comentou; uma pessoa sorriu." aria-label="O que aconteceu de fato" autoFocus />
        <details className="more" style={{ marginTop: 14 }}><summary className="link sm">Mais detalhes (opcional)</summary>
          <label className="f" style={{ marginTop: 10 }}>O que você imaginou que pensaram<textarea value={interp} onChange={e => setInterp(e.target.value)} placeholder="Ex.: acho que me acharam esquisito." /></label>
          <p className="xs dim" style={{ marginTop: 6 }}>Ninguém lê pensamentos. Isso é um palpite, não um fato.</p>
          {useBelief && <label className="f" style={{ marginTop: 10 }}><span>Quanto você acredita agora: <b>{beliefAfter}</b>/100 <span className="xs">(antes: {beliefBefore})</span></span><input type="range" min={0} max={100} step={5} value={beliefAfter} onChange={e => setBeliefAfter(+e.target.value)} /></label>}
        </details>
      </>}
      {step === 6 && <>
        <textarea value={learning} onChange={e => setLearning(e.target.value)} placeholder="Ex.: dá para esperar sem o celular; ninguém reparou." aria-label="O que você leva disso" autoFocus />
        <p className="xs dim" style={{ marginTop: 8 }}>Opcional. O que você imaginou e essa frase viram um cartão no Kit, para ler antes do próximo momento difícil.</p>
        <p className="sm gold" style={{ marginTop: 12 }} data-testid="act-line">{ACT_LINE} E você fez.</p>
      </>}

      <div className="row wrap" style={{ marginTop: 20 }}>
        {step > 0 && !(existing && step === AFTER) && <button className="btn ghost" onClick={() => setStep(step - 1)}><Icon n="back" />Voltar</button>}
        <span style={{ flex: 1 }} />
        {step === 3 && !existing && <button className="btn" onClick={savePlan} disabled={!canNext || busy}>Fazer depois</button>}
        {step === AFTER && existing && <button className="btn ghost" onClick={closeSheet}>Ainda não fiz</button>}
        {step < 6
          ? <button className="btn pri" onClick={() => setStep(step + 1)} disabled={!canNext}>{step === 3 ? "Já fiz, contar como foi" : step === 5 && !facts.trim() ? "Pular" : "Continuar"}<Icon n="arrow" /></button>
          : <button className="btn pri" onClick={finish} disabled={busy}>Concluir experimento</button>}
      </div>
    </div>
  );
}

/** "Testar um hábito" agora é o mesmo experimento (o hábito é escolhido no passo 3). */
export const HabitTest = NewExperiment;

const OSTEPS = [
  { t: "Onde você foi?", h: "Toque nos lugares ou escreva." },
  { t: "O que você fez para se proteger?", h: "Marque o que apareceu, mesmo sem querer. Pode ser mais de um." },
  { t: "O que você achou que ia acontecer?", h: "Toque numa opção ou escreva com suas palavras." },
  { t: "Aconteceu?", h: "Olhando agora, com calma. Qualquer resposta ajuda." }
];
const OUT_PLACES = ["Shopping", "Mercado", "Farmácia", "Parque", "Restaurante", "Rua", "Academia", "Show ou evento"];

/** Contar como foi uma saída, depois de sair (spec docs/specs/habitos-do-dia-a-dia.md). Grava um experimento concluído. */
export function OutingReport() {
  const { content, state, reward } = useApp();
  const [step, setStep] = useState(0);
  const [places, setPlaces] = useState("");
  const [habits, setHabits] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [prediction, setPrediction] = useState("");
  const [happened, setHappened] = useState<Happened | "">("");
  const [learning, setLearning] = useState("");
  const [busy, setBusy] = useState(false);
  const opts = [...new Set([...habitOptions(state.experiments, content.safetySuggestions), ...habits])];
  const has = (x: string) => places.toLowerCase().split(",").map(p => p.trim()).includes(x.toLowerCase());
  const addPlace = (x: string) => { if (!has(x)) setPlaces(places.trim() ? `${places.trim().replace(/,$/, "")}, ${x}` : x); };
  const toggle = (x: string) => setHabits(habits.includes(x) ? habits.filter(h => h !== x) : [...habits, x]);
  const canNext = [places.trim(), true, prediction.trim()][step];
  const save = async () => {
    setBusy(true);
    const situation = places.trim().slice(0, 200);
    await reward(act("/experiments/complete", { situation, prediction: prediction.trim(), beliefBefore: null, useBelief: false, safety: habits, tryBehavior: OUTING_TRY, plan: situation, diff: 1, planDay: null, facts: "", interp: "", learning: learning.trim(), happened, beliefAfter: null, safetyDropped: false }),
      habits.length ? "Saída registrada. Seus hábitos aparecem em “Como você mais se protege”." : "Saída registrada.", { ask: "social" });
    setBusy(false);
  };
  const st = OSTEPS[step];
  return (
    <div data-testid="outing-report">
      <p className="xs mut">Contar como foi uma saída · passo {step + 1} de 4</p>
      <div className="wsteps">{OSTEPS.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      <h2>{st.t}</h2>
      <p className="mut sm" style={{ marginBottom: 14 }}>{st.h}</p>

      {step === 0 && <>
        <input type="text" value={places} onChange={e => setPlaces(e.target.value)} placeholder="Ex.: shopping, mercado e parque" aria-label="Onde você foi" autoFocus />
        <div className="chips" style={{ marginTop: 10 }}>{OUT_PLACES.map(x => <button key={x} type="button" className={`chip ${has(x) ? "sel" : ""}`} aria-pressed={has(x)} onClick={() => addPlace(x)}>{x}</button>)}</div>
      </>}
      {step === 1 && <>
        <div className="chips">{opts.map(x => <button key={x} type="button" className={`chip ${habits.includes(x) ? "sel" : ""}`} aria-pressed={habits.includes(x)} onClick={() => toggle(x)}>{x}</button>)}</div>
        <div className="row" style={{ marginTop: 12 }}>
          <input type="text" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Outro hábito" aria-label="Outro hábito" />
          <button type="button" className="btn sm" aria-label="Usar este hábito" onClick={() => { const v = custom.trim(); if (v && !habits.includes(v)) setHabits([...habits, v]); setCustom(""); }}><Icon n="plus" /></button>
        </div>
        <p className="xs dim" style={{ marginTop: 8 }}>Notar já é um passo. Depois dá para testar largar um deles.</p>
      </>}
      {step === 2 && <>
        <textarea value={prediction} onChange={e => setPrediction(e.target.value)} placeholder="Ex.: que as pessoas iam reparar em mim." aria-label="O que você achou que ia acontecer" autoFocus />
        <Fears value={prediction} onPick={setPrediction} />
      </>}
      {step === 3 && <>
        <div className="card flat"><p className="xs mut">Você achou que</p><p style={{ marginTop: 4 }}>{prediction}</p></div>
        <div className="chips" style={{ marginTop: 12 }}>{(Object.entries(HAPPENED) as [Happened, string][]).map(([k, l]) => <button key={k} type="button" className={`chip ${happened === k ? "sel" : ""}`} aria-pressed={happened === k} onClick={() => setHappened(k)}>{k === "parcial" ? "Em parte" : l}</button>)}</div>
        <label className="f" style={{ marginTop: 14 }}>O que você leva disso? (opcional)<textarea value={learning} onChange={e => setLearning(e.target.value)} placeholder="Ex.: fiquei tenso, mas fui me soltando; ninguém comentou nada." /></label>
      </>}

      <div className="row wrap" style={{ marginTop: 20 }}>
        {step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}><Icon n="back" />Voltar</button>}
        <span style={{ flex: 1 }} />
        {step < 3
          ? <button className="btn pri" onClick={() => setStep(step + 1)} disabled={!canNext}>{step === 1 && !habits.length ? "Pular" : "Continuar"}<Icon n="arrow" /></button>
          : <button className="btn pri" onClick={save} disabled={busy || !happened}>Registrar saída</button>}
      </div>
    </div>
  );
}

export function ExperimentSheet({ id }: { id: string }) {
  const { state, sheet, run, closeSheet } = useApp();
  const e = state.experiments.find(x => x.id === id);
  if (!e) return <p>Experimento não encontrado.</p>;
  const del = () => sheet(<Confirm title="Apagar este experimento?" text="O registro sai do laboratório. O XP já ganho continua no seu histórico." yes="Apagar" onYes={() => run(api(`/experiments/${id}`, { method: "DELETE" }), "Experimento apagado.").then(closeSheet)} />);
  return (
    <>
      <p className="xs mut">{e.status === "concluido" ? "Concluído " + ago(e.doneTs!) : "Planejado " + ago(e.ts) + (e.planDay ? ` · para ${shortDay(e.planDay)}` : "")}</p>
      <h2>{e.situation}</h2>
      <div className="stack" style={{ marginTop: 14, gap: 12 }}>
        <div className="grid2">
          <div className="card flat"><p className="xs mut">O que você imaginou</p><p style={{ marginTop: 4 }}>{e.prediction}</p>{e.beliefBefore != null && <p className="xs mut" style={{ marginTop: 6 }}>Acreditava antes: {e.beliefBefore}/100</p>}</div>
          <div className="card flat"><p className="xs mut">O que aconteceu</p><p style={{ marginTop: 4 }}>{e.facts || "Ainda não registrado"}</p>{e.status === "concluido" && e.beliefAfter != null && <p className="xs mut" style={{ marginTop: 6 }}>Acreditava depois: {e.beliefAfter}/100</p>}</div>
        </div>
        {e.interp && <div><p className="xs mut">O que imaginou que pensaram (palpite)</p><p>{e.interp}</p></div>}
        {e.safety.length > 0 && <div><p className="xs mut" style={{ marginBottom: 6 }}>O que fazia para se proteger</p><div className="chips">{e.safety.map(x => <span key={x} className="chip">{x}</span>)}</div></div>}
        <div><p className="xs mut">O teste</p><p>{e.plan}</p><p className="xs mut" style={{ marginTop: 4 }}>Tentou: {e.tryBehavior} · {DIFF[e.diff]}{e.safetyDropped ? " · se protegeu menos" : ""}</p></div>
        {e.happened && <div><p className="xs mut">Aconteceu o que imaginou?</p><p>{HAPPENED[e.happened]}</p></div>}
        {e.learning && <div className="note"><b style={{ color: "var(--ink)" }}>Aprendizado:</b> {e.learning}</div>}
      </div>
      <div className="row wrap" style={{ marginTop: 18 }}>
        {e.status === "planejado" && <button className="btn pri" onClick={() => sheet(<NewExperiment existing={e} />)}>Contar como foi</button>}
        {e.status === "concluido" && <button className="btn" onClick={() => sheet(<NewExperiment situation={e.situation} />)}><Icon n="flask" />Testar de novo</button>}
        <button className="btn ghost sm" onClick={del}><Icon n="trash" />Apagar registro</button>
      </div>
    </>
  );
}
