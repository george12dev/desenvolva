"use client";
/* Laboratório de experimentos: teste curto de hábito (4 passos), contar como foi uma saída, assistente em 10 etapas e detalhe do experimento. */
import { useState } from "react";
import { dayKey, FEAR_OPTIONS, habitOptions, habitTry, isHabitTest, isOuting, OUTING_TRY, outsideTip, pastProof, triedSituations, type Experiment, type Happened } from "@desenvolva/shared";
import { act, api } from "@/lib/api";
import { useApp } from "./app-context";
import { ago, DIFF, Icon } from "./ui";
import { ActivitySheet, Confirm } from "./sheets";

const STEPS = [
  { t: "Escolha uma situação", h: "Uma situação real, concreta e próxima." },
  { t: "O que você tem medo que aconteça?", h: "Toque numa opção ou escreva com suas palavras." },
  { t: "Quanto você acredita nisso?", h: "Opcional. 0 é “não acredito nada”, 100 é “tenho certeza”." },
  { t: "O que você faz para se proteger?", h: "Coisas que você faz ali para se sentir mais seguro. Marque quantas quiser." },
  { t: "O que você quer fazer diferente?", h: "O que você vai tentar no lugar disso." },
  { t: "Como vai ser o teste?", h: "Algo possível. Pode ser uma versão pequena." },
  { t: "Agora é fazer", h: "Quando fizer, volte aqui para contar como foi." },
  { t: "O que aconteceu de verdade?", h: "Separe o que você viu do que você imaginou." },
  { t: "O que você aprendeu?", h: "Uma frase que você quer levar com você." },
  { t: "Comparar", h: "O que você imaginou e o que aconteceu." }
];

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

type W = Omit<Experiment, "id" | "ts" | "status" | "doneTs" | "beliefBefore" | "beliefAfter"> & { beliefBefore: number; beliefAfter: number };

export function NewExperiment({ existing, situation }: { existing?: Experiment; situation?: string }) {
  const { content, state, reward, closeSheet } = useApp();
  const quick = useQuick();
  const [step, setStep] = useState(existing ? 6 : 0);
  const [w, setW] = useState<W>(() => ({
    situation: existing?.situation ?? situation ?? "", prediction: existing?.prediction ?? "", beliefBefore: existing?.beliefBefore ?? 60,
    useBelief: existing?.useBelief ?? true, safety: existing?.safety ?? [], tryBehavior: existing?.tryBehavior ?? "", plan: existing?.plan ?? "",
    diff: existing?.diff ?? 1, facts: "", interp: "", learning: "", happened: "", beliefAfter: 50, safetyDropped: false, planDay: existing?.planDay ?? null
  }));
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof W>(k: K, v: W[K]) => setW(p => ({ ...p, [k]: v }));
  const plan = () => ({ situation: w.situation, prediction: w.prediction, beliefBefore: w.useBelief ? w.beliefBefore : null, useBelief: w.useBelief, safety: w.safety, tryBehavior: w.tryBehavior, plan: w.plan, diff: w.diff, planDay: w.planDay });
  const result = () => ({ facts: w.facts, interp: w.interp, learning: w.learning, happened: w.happened, beliefAfter: w.useBelief ? w.beliefAfter : null, safetyDropped: w.safetyDropped });

  const savePlan = async () => { setBusy(true); await reward(act("/experiments", plan()), "Experimento planejado. Volte quando fizer."); setBusy(false); };
  const finish = async () => {
    setBusy(true);
    if (existing) await reward(act(`/experiments/${existing.id}/result`, result()), "Experimento concluído. Você aprendeu algo testando na prática.", { ask: "experimento" });
    else await reward(act("/experiments/complete", { ...plan(), ...result() }), "Experimento concluído. Você aprendeu algo testando na prática.", { ask: "experimento" });
    setBusy(false);
  };
  const canNext = [w.situation.trim(), w.prediction.trim(), 1, 1, w.tryBehavior.trim(), w.plan.trim(), 1, 1, 1, 1][step];
  const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  const st = STEPS[step];

  return (
    <>
      <p className="xs mut">Etapa {step + 1} de 10</p>
      <div className="wsteps">{STEPS.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      <h2>{st.t}</h2>
      <p className="mut sm" style={{ marginBottom: 14 }}>{st.h}</p>

      {step === 0 && <>
        <input type="text" value={w.situation} onChange={e => set("situation", e.target.value)} placeholder="Ex.: caminhar no shopping" aria-label="Situação" autoFocus />
        <div className="chips" style={{ marginTop: 10 }}>{quick.map(x => <button key={x} type="button" className="chip" onClick={() => set("situation", x)}>{x}</button>)}</div>
      </>}
      {step === 1 && <>
        <Proof situation={w.situation} />
        <textarea value={w.prediction} onChange={e => set("prediction", e.target.value)} placeholder="Ex.: as pessoas vão perceber que estou nervoso." aria-label="O que você tem medo que aconteça" autoFocus />
        <Fears value={w.prediction} onPick={v => set("prediction", v)} />
      </>}
      {step === 2 && <>
        <label className="check"><input type="checkbox" checked={w.useBelief} onChange={e => set("useBelief", e.target.checked)} /><span>Dar uma nota de 0 a 100</span></label>
        {w.useBelief && <label className="f" style={{ marginTop: 12 }}><span>Quanto acredita: <b>{w.beliefBefore}</b>/100</span><input type="range" min={0} max={100} step={5} value={w.beliefBefore} onChange={e => set("beliefBefore", +e.target.value)} /></label>}
      </>}
      {step === 3 && <>
        <div className="chips">{[...new Set([...habitOptions(state.experiments, content.safetySuggestions), ...w.safety])].map(x => <button key={x} type="button" className={`chip ${w.safety.includes(x) ? "sel" : ""}`} aria-pressed={w.safety.includes(x)} onClick={() => set("safety", w.safety.includes(x) ? w.safety.filter(s => s !== x) : [...w.safety, x])}>{x}</button>)}</div>
        <div className="row" style={{ marginTop: 12 }}>
          <input type="text" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Outra coisa" aria-label="Outra coisa que você faz" />
          <button type="button" className="btn sm" aria-label="Adicionar" onClick={() => { const v = custom.trim(); if (v && !w.safety.includes(v)) set("safety", [...w.safety, v]); setCustom(""); }}><Icon n="plus" /></button>
        </div>
      </>}
      {step === 4 && <>
        <input type="text" value={w.tryBehavior} onChange={e => set("tryBehavior", e.target.value)} placeholder="Ex.: deixar o olhar se mover naturalmente" aria-label="O que você quer fazer diferente" autoFocus />
        {w.safety.length > 0 && <><p className="xs mut" style={{ margin: "10px 0 6px" }}>Ou solte um dos que você marcou:</p><div className="chips">{w.safety.map(x => <button key={x} type="button" className="chip" onClick={() => set("tryBehavior", "Não " + lower(x))}>Não {lower(x)}</button>)}</div></>}
      </>}
      {step === 5 && <>
        <textarea value={w.plan} onChange={e => set("plan", e.target.value)} placeholder="Ex.: caminhar 15 minutos no shopping deixando o olhar livre, sem tentar controlar a impressão." aria-label="Experimento" autoFocus />
        <p className="sm mut" style={{ margin: "12px 0 8px" }}>Intensidade</p>
        <div className="chips">{[1, 2, 3].map(n => <button key={n} type="button" className={`chip ${w.diff === n ? "sel" : ""}`} onClick={() => set("diff", n)}>{DIFF[n]}</button>)}</div>
        <p className="xs dim" style={{ marginTop: 10 }}>Se parecer grande demais, diminua. Experimentos pequenos ensinam muito.</p>
        {!existing && <PlanDay value={w.planDay} onChange={v => set("planDay", v)} />}
      </>}
      {step === 6 && <>
        <div className="card flat"><p className="xs mut">Seu experimento</p><p style={{ marginTop: 4 }}>{w.plan || w.tryBehavior}</p></div>
        <label className="check" style={{ marginTop: 12 }}><input type="checkbox" checked={w.safetyDropped} onChange={e => set("safetyDropped", e.target.checked)} /><span>Consegui me proteger menos, mesmo que só um pouco</span></label>
        <p className="xs dim" style={{ marginTop: 10 }}>Se ainda não fez, salve como planejado e volte depois. Sem prazo.</p>
      </>}
      {step === 7 && <>
        <label className="f">O que você viu e ouviu<textarea value={w.facts} onChange={e => set("facts", e.target.value)} placeholder="Só o que deu para ver e ouvir." /></label>
        <label className="f" style={{ marginTop: 12 }}>O que você imaginou que pensaram<textarea value={w.interp} onChange={e => set("interp", e.target.value)} placeholder="Ex.: acho que me acharam esquisito." /></label>
        <p className="xs dim" style={{ marginTop: 8 }}>Ninguém lê pensamentos. O que você imaginou é um palpite, não um fato.</p>
      </>}
      {step === 8 && <textarea value={w.learning} onChange={e => set("learning", e.target.value)} placeholder="Ex.: não preciso controlar meu olhar para continuar fazendo minhas coisas." aria-label="Aprendizado" autoFocus />}
      {step === 9 && <>
        <div className="grid2">
          <div className="card flat"><p className="xs mut">Você imaginou</p><p style={{ marginTop: 4 }}>{w.prediction}</p></div>
          <div className="card flat"><p className="xs mut">Aconteceu</p><p style={{ marginTop: 4 }}>{w.facts || "Sem registro"}</p></div>
        </div>
        <p className="sm mut" style={{ margin: "14px 0 8px" }}>O que você imaginou aconteceu?</p>
        <div className="chips">{(Object.entries(HAPPENED) as [Happened, string][]).map(([k, l]) => <button key={k} type="button" className={`chip ${w.happened === k ? "sel" : ""}`} onClick={() => set("happened", k)}>{k === "parcial" ? "Em parte" : l}</button>)}</div>
        {w.useBelief && <label className="f" style={{ marginTop: 14 }}><span>Quanto você acredita nisso agora: <b>{w.beliefAfter}</b>/100 <span className="xs">(antes: {w.beliefBefore})</span></span><input type="range" min={0} max={100} step={5} value={w.beliefAfter} onChange={e => set("beliefAfter", +e.target.value)} /></label>}
        <p className="xs dim" style={{ marginTop: 10 }}>Qualquer resposta ajuda. Se aconteceu, você também vê como lidou com isso.</p>
      </>}

      <div className="row wrap" style={{ marginTop: 20 }}>
        {step > 0 && !(existing && step === 6) && <button className="btn ghost" onClick={() => setStep(step - 1)}><Icon n="back" />Voltar</button>}
        <span style={{ flex: 1 }} />
        {step === 5 && !existing && <button className="btn" onClick={savePlan} disabled={!w.plan.trim() || busy}>Salvar como planejado</button>}
        {step === 6 && existing && <button className="btn ghost" onClick={closeSheet}>Ainda não fiz</button>}
        {step < 9
          ? <button className="btn pri" onClick={() => setStep(step + 1)} disabled={!canNext}>{step === 5 ? "Já fiz, registrar agora" : step === 6 ? "Realizei" : "Continuar"}<Icon n="arrow" /></button>
          : <button className="btn pri" onClick={finish} disabled={busy}>Concluir experimento</button>}
      </div>
    </>
  );
}

const HSTEPS = [
  { t: "Onde você vai testar?", h: "Um lugar ou situação real, que você vai viver em breve." },
  { t: "Qual hábito de proteção você vai largar?", h: "O que você faz para se sentir mais seguro ali, às vezes sem perceber. Escolha um." },
  { t: "Sem esse hábito, o que você acha que vai acontecer?", h: "Toque numa opção ou escreva com suas palavras." },
  { t: "Como foi?", h: "Veja se o que você imaginou aconteceu. Qualquer resposta ajuda." }
];

/** Teste curto de hábito de proteção (spec docs/specs/dentro-fora-habito-cartao.md). Grava um experimento comum. */
export function HabitTest({ existing, situation: again, habit: pick }: { existing?: Experiment; situation?: string; habit?: string }) {
  const { content, state, reward, closeSheet } = useApp();
  const quick = useQuick();
  const [step, setStep] = useState(existing ? 3 : again && pick ? 2 : 0);
  const [situation, setSituation] = useState(existing?.situation ?? again ?? "");
  const [habit, setHabit] = useState(existing?.safety[0] ?? pick ?? "");
  const [custom, setCustom] = useState("");
  const [prediction, setPrediction] = useState(existing?.prediction ?? "");
  const [planDay, setPlanDay] = useState<string | null>(null);
  const [happened, setHappened] = useState<Happened | "">("");
  const [facts, setFacts] = useState("");
  const [learning, setLearning] = useState("");
  const [busy, setBusy] = useState(false);
  const lower = (x: string) => x.charAt(0).toLowerCase() + x.slice(1);
  const plan = () => ({ situation: situation.trim(), prediction: prediction.trim(), beliefBefore: null, useBelief: false, safety: [habit], tryBehavior: habitTry(habit), plan: `${situation.trim()}, sem ${lower(habit)}`, diff: 1, planDay });
  const result = () => ({ facts: facts.trim(), interp: "", learning: learning.trim(), happened, beliefAfter: null, safetyDropped: true });
  const done = learning.trim() ? "Teste concluído. O que você aprendeu virou um cartão no seu Kit." : "Teste concluído. Você largou o hábito e viu o que aconteceu.";
  const savePlan = async () => { setBusy(true); await reward(act("/experiments", plan()), "Teste planejado. Volte aqui quando fizer."); setBusy(false); };
  const finish = async () => {
    setBusy(true);
    if (existing) await reward(act(`/experiments/${existing.id}/result`, result()), done, { ask: "experimento" });
    else await reward(act("/experiments/complete", { ...plan(), ...result() }), done, { ask: "experimento" });
    setBusy(false);
  };
  const habits = [...new Set([...habitOptions(state.experiments, content.safetySuggestions), ...(habit ? [habit] : [])])];
  const canNext = [situation.trim(), habit, prediction.trim()][step];
  const st = HSTEPS[step];
  return (
    <div data-testid="habit-test">
      <p className="xs mut">Testar um hábito · passo {step + 1} de 4</p>
      <div className="wsteps">{HSTEPS.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      <h2>{st.t}</h2>
      <p className="mut sm" style={{ marginBottom: 14 }}>{st.h}</p>

      {step === 0 && <>
        <input type="text" value={situation} onChange={e => setSituation(e.target.value)} placeholder="Ex.: fila do mercado" aria-label="Onde" autoFocus />
        <div className="chips" style={{ marginTop: 10 }}>{quick.map(x => <button key={x} type="button" className="chip" onClick={() => setSituation(x)}>{x}</button>)}</div>
      </>}
      {step === 1 && <>
        <div className="chips">{habits.map(x => <button key={x} type="button" className={`chip ${habit === x ? "sel" : ""}`} aria-pressed={habit === x} onClick={() => setHabit(x)}>{x}</button>)}</div>
        <div className="row" style={{ marginTop: 12 }}>
          <input type="text" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Outro hábito" aria-label="Outro hábito" />
          <button type="button" className="btn sm" aria-label="Usar este hábito" onClick={() => { const v = custom.trim(); if (v) setHabit(v); setCustom(""); }}><Icon n="plus" /></button>
        </div>
      </>}
      {step === 2 && <>
        <Proof situation={situation} />
        <div className="card flat" style={{ marginBottom: 10 }}><p className="xs mut">Você vai largar de propósito</p><p style={{ marginTop: 4 }}>{habit}, em: {situation}</p></div>
        <textarea value={prediction} onChange={e => setPrediction(e.target.value)} placeholder="Ex.: alguém vai comentar que estou parado sem fazer nada." aria-label="O que você acha que vai acontecer" autoFocus />
        <Fears value={prediction} onPick={setPrediction} />
        <PlanDay value={planDay} onChange={setPlanDay} />
      </>}
      {step === 3 && <>
        <div className="card flat"><p className="xs mut">Você imaginou</p><p style={{ marginTop: 4 }}>{prediction}</p></div>
        <p className="sm mut" style={{ margin: "14px 0 8px" }}>Isso aconteceu?</p>
        <div className="chips">{(Object.entries(HAPPENED) as [Happened, string][]).map(([k, l]) => <button key={k} type="button" className={`chip ${happened === k ? "sel" : ""}`} aria-pressed={happened === k} onClick={() => setHappened(k)}>{k === "parcial" ? "Em parte" : l}</button>)}</div>
        <label className="f" style={{ marginTop: 14 }}>O que aconteceu de fato? (opcional)<textarea value={facts} onChange={e => setFacts(e.target.value)} placeholder="O que você viu e ouviu." /></label>
        <label className="f" style={{ marginTop: 12 }}>O que você leva disso?<textarea value={learning} onChange={e => setLearning(e.target.value)} placeholder="Ex.: dá para esperar sem o celular; ninguém reparou." /></label>
        <p className="xs dim" style={{ marginTop: 8 }}>O que você imaginou e essa frase viram um cartão no Kit, para ler antes do próximo momento difícil.</p>
      </>}

      <div className="row wrap" style={{ marginTop: 20 }}>
        {step > 0 && !(existing && step === 3) && <button className="btn ghost" onClick={() => setStep(step - 1)}><Icon n="back" />Voltar</button>}
        <span style={{ flex: 1 }} />
        {step === 2 && <button className="btn" onClick={savePlan} disabled={!canNext || busy}>Fazer depois</button>}
        {step === 3 && existing && <button className="btn ghost" onClick={closeSheet}>Ainda não fiz</button>}
        {step < 3
          ? <button className="btn pri" onClick={() => setStep(step + 1)} disabled={!canNext}>{step === 2 ? "Já fiz, registrar" : "Continuar"}<Icon n="arrow" /></button>
          : <button className="btn pri" onClick={finish} disabled={busy || !happened}>Concluir teste</button>}
      </div>
    </div>
  );
}

const OSTEPS = [
  { t: "Onde você foi?", h: "Toque nos lugares ou escreva." },
  { t: "O que você fez para se proteger?", h: "Marque o que apareceu, mesmo sem querer. Pode ser mais de um." },
  { t: "O que você achou que ia acontecer?", h: "Toque numa opção ou escreva com suas palavras." },
  { t: "Aconteceu?", h: "Olhando agora, com calma. Qualquer resposta ajuda." }
];
const OUT_PLACES = ["Shopping", "Mercado", "Farmácia", "Parque", "Restaurante", "Rua"];

/** Contar como foi uma saída, depois de sair (spec docs/specs/habitos-do-dia-a-dia.md). Grava um experimento concluído. */
export function OutingReport() {
  const { content, state, reward, sheet } = useApp();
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
      "Saída registrada.");
    setBusy(false);
    sheet(<NextOuting situation={situation} habits={habits} fear={prediction.trim()} />);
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

/** Depois de contar a saída: o que treinar na próxima. Largar um hábito de propósito (teste curto) e uma ação para fora na hora. */
function NextOuting({ situation, habits, fear }: { situation: string; habits: string[]; fear: string }) {
  const { sheet, closeSheet } = useApp();
  const [habit, setHabit] = useState(habits[0] ?? "");
  return (
    <div data-testid="next-outing">
      <p className="xs mut">Para a próxima saída</p>
      <h2>Agora é treinar</h2>
      <p className="mut sm" style={{ marginBottom: 14 }}>Contar ajuda a enxergar. O que muda é testar na próxima vez. Dois passos pequenos:</p>
      <div className="card flat" style={{ marginBottom: 12 }}>
        <p className="xs mut">1 · Largue um hábito de propósito</p>
        {habits.length
          ? <>
            {habits.length > 1 && <div className="chips" style={{ marginTop: 8 }}>{habits.map(x => <button key={x} type="button" className={`chip ${habit === x ? "sel" : ""}`} aria-pressed={habit === x} onClick={() => setHabit(x)}>{x}</button>)}</div>}
            <p className="sm" style={{ marginTop: 8 }}>Na próxima vez em {situation}, tente <b>não</b> fazer: {habit.charAt(0).toLowerCase() + habit.slice(1)}. Depois confira se o que você teme acontece.</p>
            <button className="btn pri sm" style={{ marginTop: 10 }} onClick={() => sheet(<HabitTest situation={situation} habit={habit} />)}><Icon n="flask" />Planejar o teste</button>
          </>
          : <>
            <p className="sm" style={{ marginTop: 8 }}>Na próxima saída, repare no que você faz para se proteger. Depois escolha um para largar.</p>
            <button className="btn sm" style={{ marginTop: 10 }} onClick={() => sheet(<HabitTest situation={situation} />)}><Icon n="flask" />Testar um hábito</button>
          </>}
      </div>
      <div className="card flat">
        <p className="xs mut">2 · Na hora, leve a atenção para fora</p>
        <p className="sm" style={{ marginTop: 8 }}>{outsideTip(habit, fear)}</p>
        <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => sheet(<ActivitySheet id="a17" />)}>Treinar antes: Atenção dentro e fora</button>
      </div>
      <div className="row" style={{ marginTop: 18 }}><span style={{ flex: 1 }} /><button className="btn ghost" onClick={closeSheet}>Fechar</button></div>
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
        {e.status === "planejado" && <button className="btn pri" onClick={() => sheet(isHabitTest(e) ? <HabitTest existing={e} /> : <NewExperiment existing={e} />)}>Registrar resultado</button>}
        {e.status === "concluido" && <button className="btn" onClick={() => sheet(isHabitTest(e) || isOuting(e) ? <HabitTest situation={e.situation} /> : <NewExperiment situation={e.situation} />)}><Icon n="flask" />Testar de novo</button>}
        <button className="btn ghost sm" onClick={del}><Icon n="trash" />Apagar registro</button>
      </div>
    </>
  );
}
