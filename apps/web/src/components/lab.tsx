"use client";
/* Laboratório de experimentos: teste curto de hábito (4 passos), assistente em 10 etapas e detalhe do experimento. */
import { useState } from "react";
import { dayKey, habitTry, isHabitTest, type Experiment, type Happened } from "@desenvolva/shared";
import { act, api } from "@/lib/api";
import { useApp } from "./app-context";
import { ago, DIFF, Icon } from "./ui";
import { Confirm } from "./sheets";

const STEPS = [
  { t: "Escolha uma situação", h: "Uma situação real, concreta e próxima." },
  { t: "Qual é a previsão ou o medo?", h: "O que você teme que aconteça? Escreva como uma previsão." },
  { t: "Quanto você acredita nisso?", h: "Opcional. 0 é “não acredito nada”, 100 é “tenho certeza”." },
  { t: "Comportamentos de segurança", h: "O que você costuma fazer para se proteger nessa situação?" },
  { t: "O que você quer experimentar?", h: "Qual comportamento novo você quer testar no lugar?" },
  { t: "Defina o experimento", h: "Realista e gradual. Pode ser uma versão pequena." },
  { t: "Realize a experiência", h: "Quando fizer, volte aqui para registrar." },
  { t: "O que realmente aconteceu?", h: "Separe o que você observou do que você interpretou." },
  { t: "O que você aprendeu?", h: "Uma frase que você quer levar com você." },
  { t: "Previsão x resultado", h: "Compare o que você previu com o que observou." }
];

export const HAPPENED: Record<string, string> = { nao: "Não aconteceu", parcial: "Aconteceu em parte", sim: "Aconteceu", incerto: "Não sei dizer" };
const QUICK = ["Caminhar no shopping", "Comer em restaurante", "Ir a um show", "Conversa no trabalho", "Fila do mercado", "Academia"];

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

type W = Omit<Experiment, "id" | "ts" | "status" | "doneTs" | "beliefBefore" | "beliefAfter"> & { beliefBefore: number; beliefAfter: number };

export function NewExperiment({ existing }: { existing?: Experiment }) {
  const { content, reward, closeSheet } = useApp();
  const [step, setStep] = useState(existing ? 6 : 0);
  const [w, setW] = useState<W>(() => ({
    situation: existing?.situation ?? "", prediction: existing?.prediction ?? "", beliefBefore: existing?.beliefBefore ?? 60,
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
        <div className="chips" style={{ marginTop: 10 }}>{QUICK.map(x => <button key={x} type="button" className="chip" onClick={() => set("situation", x)}>{x}</button>)}</div>
      </>}
      {step === 1 && <>
        <textarea value={w.prediction} onChange={e => set("prediction", e.target.value)} placeholder="Ex.: as pessoas vão perceber que estou olhando e vão achar estranho." aria-label="Previsão" autoFocus />
        <p className="xs dim" style={{ marginTop: 8 }}>Dica: escreva algo que daria para observar. “Vão rir de mim” é testável. “Vão me achar estranho” é uma interpretação sobre o que pensam.</p>
      </>}
      {step === 2 && <>
        <label className="check"><input type="checkbox" checked={w.useBelief} onChange={e => set("useBelief", e.target.checked)} /><span>Registrar a intensidade da crença</span></label>
        {w.useBelief && <label className="f" style={{ marginTop: 12 }}><span>Crença: <b>{w.beliefBefore}</b>/100</span><input type="range" min={0} max={100} step={5} value={w.beliefBefore} onChange={e => set("beliefBefore", +e.target.value)} /></label>}
      </>}
      {step === 3 && <>
        <div className="chips">{[...new Set([...content.safetySuggestions, ...w.safety])].map(x => <button key={x} type="button" className={`chip ${w.safety.includes(x) ? "sel" : ""}`} aria-pressed={w.safety.includes(x)} onClick={() => set("safety", w.safety.includes(x) ? w.safety.filter(s => s !== x) : [...w.safety, x])}>{x}</button>)}</div>
        <div className="row" style={{ marginTop: 12 }}>
          <input type="text" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Outro comportamento" aria-label="Outro comportamento" />
          <button type="button" className="btn sm" aria-label="Adicionar" onClick={() => { const v = custom.trim(); if (v && !w.safety.includes(v)) set("safety", [...w.safety, v]); setCustom(""); }}><Icon n="plus" /></button>
        </div>
      </>}
      {step === 4 && <>
        <input type="text" value={w.tryBehavior} onChange={e => set("tryBehavior", e.target.value)} placeholder="Ex.: deixar o olhar se mover naturalmente" aria-label="Comportamento a experimentar" autoFocus />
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
        <label className="check" style={{ marginTop: 12 }}><input type="checkbox" checked={w.safetyDropped} onChange={e => set("safetyDropped", e.target.checked)} /><span>Consegui reduzir o comportamento de segurança, mesmo que só em parte</span></label>
        <p className="xs dim" style={{ marginTop: 10 }}>Se ainda não fez, salve como planejado e volte depois. Sem prazo.</p>
      </>}
      {step === 7 && <>
        <label className="f">Fatos observados<textarea value={w.facts} onChange={e => set("facts", e.target.value)} placeholder="O que você viu e ouviu de fato?" /></label>
        <label className="f" style={{ marginTop: 12 }}>Interpretações<textarea value={w.interp} onChange={e => set("interp", e.target.value)} placeholder="O que você imaginou que os outros pensaram?" /></label>
        <p className="xs dim" style={{ marginTop: 8 }}>Não temos acesso ao que os outros pensam. Interpretações são hipóteses, não fatos.</p>
      </>}
      {step === 8 && <textarea value={w.learning} onChange={e => set("learning", e.target.value)} placeholder="Ex.: não preciso controlar meu olhar para continuar fazendo minhas coisas." aria-label="Aprendizado" autoFocus />}
      {step === 9 && <>
        <div className="grid2">
          <div className="card flat"><p className="xs mut">Você previu</p><p style={{ marginTop: 4 }}>{w.prediction}</p></div>
          <div className="card flat"><p className="xs mut">Você observou</p><p style={{ marginTop: 4 }}>{w.facts || "Sem registro"}</p></div>
        </div>
        <p className="sm mut" style={{ margin: "14px 0 8px" }}>A previsão aconteceu?</p>
        <div className="chips">{(Object.entries(HAPPENED) as [Happened, string][]).map(([k, l]) => <button key={k} type="button" className={`chip ${w.happened === k ? "sel" : ""}`} onClick={() => set("happened", k)}>{k === "parcial" ? "Em parte" : l}</button>)}</div>
        {w.useBelief && <label className="f" style={{ marginTop: 14 }}><span>Quanto você acredita na previsão agora: <b>{w.beliefAfter}</b>/100 <span className="xs">(antes: {w.beliefBefore})</span></span><input type="range" min={0} max={100} step={5} value={w.beliefAfter} onChange={e => set("beliefAfter", +e.target.value)} /></label>}
        <p className="xs dim" style={{ marginTop: 10 }}>Qualquer resultado é informação. Se a previsão aconteceu, você também aprende como lidou com isso.</p>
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
  { t: "O que você prevê que acontece sem ele?", h: "Escreva algo concreto, que daria para ver acontecer ou não." },
  { t: "Como foi?", h: "Confira se a previsão se cumpriu. Qualquer resposta é informação." }
];

/** Teste curto de hábito de proteção (spec docs/specs/dentro-fora-habito-cartao.md). Grava um experimento comum. */
export function HabitTest({ existing }: { existing?: Experiment }) {
  const { content, reward, closeSheet } = useApp();
  const [step, setStep] = useState(existing ? 3 : 0);
  const [situation, setSituation] = useState(existing?.situation ?? "");
  const [habit, setHabit] = useState(existing?.safety[0] ?? "");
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
  const habits = [...new Set([...content.safetySuggestions, ...(habit ? [habit] : [])])];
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
        <div className="chips" style={{ marginTop: 10 }}>{QUICK.map(x => <button key={x} type="button" className="chip" onClick={() => setSituation(x)}>{x}</button>)}</div>
      </>}
      {step === 1 && <>
        <div className="chips">{habits.map(x => <button key={x} type="button" className={`chip ${habit === x ? "sel" : ""}`} aria-pressed={habit === x} onClick={() => setHabit(x)}>{x}</button>)}</div>
        <div className="row" style={{ marginTop: 12 }}>
          <input type="text" value={custom} onChange={e => setCustom(e.target.value)} placeholder="Outro hábito" aria-label="Outro hábito" />
          <button type="button" className="btn sm" aria-label="Usar este hábito" onClick={() => { const v = custom.trim(); if (v) setHabit(v); setCustom(""); }}><Icon n="plus" /></button>
        </div>
      </>}
      {step === 2 && <>
        <div className="card flat" style={{ marginBottom: 10 }}><p className="xs mut">Você vai largar de propósito</p><p style={{ marginTop: 4 }}>{habit}, em: {situation}</p></div>
        <textarea value={prediction} onChange={e => setPrediction(e.target.value)} placeholder="Ex.: se eu guardar o celular na fila, alguém vai comentar que estou parado sem fazer nada." aria-label="Previsão" autoFocus />
        <p className="xs dim" style={{ marginTop: 8 }}>“Alguém vai comentar” dá para conferir. “Vão me achar estranho” é um palpite sobre o que pensam.</p>
        <PlanDay value={planDay} onChange={setPlanDay} />
      </>}
      {step === 3 && <>
        <div className="card flat"><p className="xs mut">Você previu</p><p style={{ marginTop: 4 }}>{prediction}</p></div>
        <p className="sm mut" style={{ margin: "14px 0 8px" }}>Isso aconteceu?</p>
        <div className="chips">{(Object.entries(HAPPENED) as [Happened, string][]).map(([k, l]) => <button key={k} type="button" className={`chip ${happened === k ? "sel" : ""}`} aria-pressed={happened === k} onClick={() => setHappened(k)}>{k === "parcial" ? "Em parte" : l}</button>)}</div>
        <label className="f" style={{ marginTop: 14 }}>O que aconteceu de fato? (opcional)<textarea value={facts} onChange={e => setFacts(e.target.value)} placeholder="O que você viu e ouviu." /></label>
        <label className="f" style={{ marginTop: 12 }}>O que você leva disso?<textarea value={learning} onChange={e => setLearning(e.target.value)} placeholder="Ex.: dá para esperar sem o celular; ninguém reparou." /></label>
        <p className="xs dim" style={{ marginTop: 8 }}>Sua previsão e essa frase viram um cartão no Kit, para ler antes do próximo momento difícil.</p>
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
          <div className="card flat"><p className="xs mut">Previsão</p><p style={{ marginTop: 4 }}>{e.prediction}</p>{e.beliefBefore != null && <p className="xs mut" style={{ marginTop: 6 }}>Crença antes: {e.beliefBefore}/100</p>}</div>
          <div className="card flat"><p className="xs mut">Fatos observados</p><p style={{ marginTop: 4 }}>{e.facts || "Ainda não registrado"}</p>{e.status === "concluido" && e.beliefAfter != null && <p className="xs mut" style={{ marginTop: 6 }}>Crença depois: {e.beliefAfter}/100</p>}</div>
        </div>
        {e.interp && <div><p className="xs mut">Interpretações (hipóteses)</p><p>{e.interp}</p></div>}
        {e.safety.length > 0 && <div><p className="xs mut" style={{ marginBottom: 6 }}>Comportamentos de segurança</p><div className="chips">{e.safety.map(x => <span key={x} className="chip">{x}</span>)}</div></div>}
        <div><p className="xs mut">Experimento</p><p>{e.plan}</p><p className="xs mut" style={{ marginTop: 4 }}>Comportamento testado: {e.tryBehavior} · {DIFF[e.diff]}{e.safetyDropped ? " · reduziu segurança" : ""}</p></div>
        {e.happened && <div><p className="xs mut">A previsão aconteceu?</p><p>{HAPPENED[e.happened]}</p></div>}
        {e.learning && <div className="note"><b style={{ color: "var(--ink)" }}>Aprendizado:</b> {e.learning}</div>}
      </div>
      <div className="row wrap" style={{ marginTop: 18 }}>
        {e.status === "planejado" && <button className="btn pri" onClick={() => sheet(isHabitTest(e) ? <HabitTest existing={e} /> : <NewExperiment existing={e} />)}>Registrar resultado</button>}
        <button className="btn ghost sm" onClick={del}><Icon n="trash" />Apagar registro</button>
      </div>
    </>
  );
}
