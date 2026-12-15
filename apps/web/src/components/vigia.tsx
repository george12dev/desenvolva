"use client";
/* Guia de 1 minuto "Modo vigia": para usar na hora (spec docs/specs/habitos-do-dia-a-dia.md).
   Um passo por tela, só tocar. Não mexe em XP. */
import { useState } from "react";
import { VIGIA_END, VIGIA_STEPS } from "@desenvolva/shared";
import { useApp } from "./app-context";
import { Icon } from "./ui";

export function VigiaGuide() {
  const { closeSheet } = useApp();
  const [step, setStep] = useState(0);
  const [checked, setChecked] = useState<string[]>([]);
  const end = step >= VIGIA_STEPS.length;
  const st = VIGIA_STEPS[Math.min(step, VIGIA_STEPS.length - 1)];
  const toggle = (x: string) => setChecked(checked.includes(x) ? checked.filter(c => c !== x) : [...checked, x]);
  return (
    <div data-testid="vigia-guide">
      <p className="xs mut">Modo vigia · {end ? "pronto" : `passo ${step + 1} de ${VIGIA_STEPS.length}`}</p>
      <div className="wsteps">{VIGIA_STEPS.map((_, i) => <i key={i} className={i <= step ? "on" : ""} />)}</div>
      {end
        ? <><h2>Você voltou para fora</h2><p className="sm" style={{ marginTop: 8 }}>{VIGIA_END}</p></>
        : <>
          <h2>{st.title}</h2>
          <p style={{ marginTop: 8, fontSize: 17, lineHeight: 1.5 }}>{st.text}</p>
          {st.checks && <div className="chips" style={{ marginTop: 14 }}>{st.checks.map(x => <button key={x} type="button" className={`chip ${checked.includes(x) ? "sel" : ""}`} aria-pressed={checked.includes(x)} onClick={() => toggle(x)}>{checked.includes(x) && <Icon n="check" />}{x}</button>)}</div>}
        </>}
      <div className="row" style={{ marginTop: 20 }}>
        {step > 0 && !end && <button className="btn ghost" onClick={() => setStep(step - 1)}><Icon n="back" />Voltar</button>}
        <span style={{ flex: 1 }} />
        {end
          ? <><button className="btn ghost" onClick={() => { setStep(0); setChecked([]); }}>Fazer de novo</button><button className="btn pri" onClick={closeSheet}>Fechar</button></>
          : <button className="btn pri" onClick={() => setStep(step + 1)}>{step === VIGIA_STEPS.length - 1 ? "Pronto" : "Próximo"}<Icon n="arrow" /></button>}
      </div>
    </div>
  );
}
