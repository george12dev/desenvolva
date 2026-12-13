"use client";
/* Caminho "Estou remoendo": um lugar só para quando a cabeça fica girando no mesmo assunto.
   3 passos, um por tela: dar nome, acalmar o corpo (1 minuto aqui mesmo), fechar o ciclo.
   O caminho não mexe em XP; só o registro do Remoedor, se a pessoa quiser, conta como já contava.
   Spec: docs/specs/estou-remoendo.md */
import { useEffect, useState } from "react";
import { RUMINATION_BREATH_SECS, RUMINATION_STEPS, RUMINATION_SWITCH, RUMINATION_TOPICS } from "@desenvolva/shared";
import { useApp } from "./app-context";
import { ThoughtSheet } from "./bestiary";
import { Icon } from "./ui";

/** Botão de entrada, visível no topo do Kit mesmo com tudo recolhido. */
export function RuminationButton() {
  const { sheet } = useApp();
  return (
    <button className="card flat kitbtn hl" style={{ marginTop: 0, marginBottom: 12 }} data-testid="rumination-button" onClick={() => sheet(<RuminationPath />)}>
      <span className="ic"><Icon n="shuffle" /></span>
      <span className="tx"><b>Estou remoendo</b><span className="sm mut">3 passos para sair do loop: dar nome, acalmar o corpo, fechar o ciclo.</span></span>
      <Icon n="arrow" />
    </button>
  );
}

function Breath({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState(RUMINATION_BREATH_SECS);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return;
    if (left <= 0) { setRun(false); onDone(); return; }
    const t = setTimeout(() => setLeft(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [run, left]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="timer" data-timer-running={run || undefined}>
      <div className={`breath ${run ? "go" : ""}`}><b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</b></div>
      <p className="cue" aria-live="polite">{left <= 0 ? "Pronto." : run ? "Puxe o ar quando o círculo cresce. Solte devagar quando ele diminui." : "Toque em começar e acompanhe o círculo."}</p>
      {left > 0 && <button className="btn" onClick={() => setRun(!run)}><Icon n={run ? "pause" : "play"} />{run ? "Pausar" : "Começar 1 minuto"}</button>}
    </div>
  );
}

export function RuminationPath() {
  const { sheet } = useApp();
  const [step, setStep] = useState(0);
  const [topicId, setTopicId] = useState("");
  const [breathed, setBreathed] = useState(false);
  const [switching, setSwitching] = useState(false);
  const topic = RUMINATION_TOPICS.find(t => t.id === topicId);
  const st = RUMINATION_STEPS[step];
  return (
    <div className="rumpath" data-testid="rumination-path">
      <p className="xs mut">Estou remoendo · Passo {step + 1} de {RUMINATION_STEPS.length}</p>
      <h2>{st.title}</h2>
      <p className="mut sm" style={{ margin: "6px 0 14px" }}>{st.hint}</p>

      {step === 0 && <>
        <div className="list" role="group" aria-label="Sobre o que é">{RUMINATION_TOPICS.map(t => (
          <button key={t.id} className={`li${t.id === topicId ? " sel" : ""}`} aria-pressed={t.id === topicId} onClick={() => setTopicId(t.id)}>
            <div className="tx"><b>{t.title}</b><span style={{ whiteSpace: "normal" }}>{t.hint}</span></div>
          </button>
        ))}</div>
        {topic && <div className="card flat" style={{ marginTop: 12 }} data-testid="rumination-topic">
          <p className="sm"><b>O fato:</b> {topic.fact}</p>
          <p className="sm" style={{ marginTop: 6 }}><b>A história da cabeça:</b> {topic.story}</p>
          <h4 className="sm" style={{ margin: "12px 0 6px" }}>Outras explicações possíveis</h4>
          <ul className="kitphrases">{topic.others.map((t, i) => <li key={i}>{t}</li>)}</ul>
          <p className="sm" style={{ marginTop: 12 }}><b>Diga para si:</b> {topic.selfTalk}</p>
          {topic.action && <p className="xs mut" style={{ marginTop: 8 }}>{topic.action}</p>}
        </div>}
      </>}

      {step === 1 && <>
        <Breath onDone={() => setBreathed(true)} />
        {!breathed && <p className="xs dim" style={{ textAlign: "center" }}>Pode pular se preferir.</p>}
      </>}

      {step === 2 && <>
        <div className="list">
          <button className="li" onClick={() => sheet(<ThoughtSheet monsterId="remoedor" />)}>
            <div className="tx"><b>Escrever em uma frase o que aprendi</b><span style={{ whiteSpace: "normal" }}>Fica guardado como resposta ao Remoedor.</span></div>
            <Icon n="arrow" />
          </button>
          <button className={`li${switching ? " sel" : ""}`} aria-expanded={switching} onClick={() => setSwitching(!switching)}>
            <div className="tx"><b>Mudar de atividade</b><span style={{ whiteSpace: "normal" }}>Algo pequeno, com as mãos ou o corpo.</span></div>
          </button>
        </div>
        {switching && <ul className="kitphrases" style={{ marginTop: 12 }} data-testid="rumination-switch">{RUMINATION_SWITCH.map((t, i) => <li key={i}>{t}</li>)}</ul>}
        <p className="xs mut" style={{ marginTop: 14 }}>Voltou a girar? Tudo bem, acontece. Combine um horário curto para pensar nisso depois (por exemplo, 10 minutos às 19h) ou faça o caminho de novo.</p>
      </>}

      <div className="row" style={{ marginTop: 18 }}>
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Voltar</button>}
        {step === 0 && <button className="btn pri" disabled={!topic} onClick={() => setStep(1)}>Próximo</button>}
        {step === 1 && <button className="btn pri" onClick={() => setStep(2)}>{breathed ? "Próximo" : "Pular"}</button>}
        {step === 2 && <button className="btn pri" onClick={() => setStep(0)}>Fazer de novo</button>}
      </div>
    </div>
  );
}
