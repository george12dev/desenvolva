"use client";
/* Pilares escolhidos (docs/specs/pilares-escolhidos.md): substituem o antigo "Meu foco".
   Salvos no perfil. Sem escolha ainda, valem os pilares 2 e 3, ou os três se "Meu foco" estava desligado neste aparelho. */
import { useEffect, useState } from "react";
import { ACT_LINE, chosenPillars, pickedToday, pillarContent, PILLARS, type Content, type PillarId } from "@desenvolva/shared";
import { useApp } from "./app-context";

const OLD_FOCUS_KEY = "desenvolva:foco";

export function usePillars(): [PillarId[], (p: PillarId[]) => void] {
  const { state, savePrefs } = useApp();
  const [focusOff, setFocusOff] = useState(false);
  useEffect(() => { try { setFocusOff(localStorage.getItem(OLD_FOCUS_KEY) === "0"); } catch { /* sem localStorage */ } }, []);
  const pillars = chosenPillars(state.profile.pillars, focusOff);
  const set = (p: PillarId[]) => { if (p.length) void savePrefs({ pillars: p }); };
  return [pillars, set];
}

/** O conteúdo que o Hoje sugere, pelos pilares. O desafio escolhido hoje na escada continua valendo. */
export function usePillarContent(content: Content): Content {
  const [pillars] = usePillars();
  const { state } = useApp();
  const picked = pickedToday(state);
  return pillarContent(content, pillars, picked ? [picked] : []);
}

/** "O que você quer desenvolver?": os 3 pilares, sempre pelo menos 1 marcado. */
export function PillarChoice({ value, onChange }: { value: PillarId[]; onChange: (p: PillarId[]) => void }) {
  const toggle = (id: PillarId) => {
    const next = value.includes(id) ? value.filter(x => x !== id) : [...value, id];
    if (next.length) onChange(PILLARS.map(p => p.id).filter(x => next.includes(x)));
  };
  return (
    <div data-testid="pillars">
      <p className="sm mut" style={{ marginBottom: 8 }}>O que você quer desenvolver? Marque 1, 2 ou os 3.</p>
      <div className="stack" style={{ gap: 8 }}>{PILLARS.map(p => {
        const on = value.includes(p.id);
        return (
          <button key={p.id} type="button" className={`chip pillar ${on ? "sel" : ""}`} aria-pressed={on} onClick={() => toggle(p.id)} data-pillar={p.id}>
            <span><b style={{ fontWeight: 600 }}>{p.n} · {p.name}</b><span className="xs mut" style={{ display: "block", marginTop: 2 }}>{p.line}</span></span>
          </button>
        );
      })}</div>
      <p className="xs dim" style={{ marginTop: 8 }}>{ACT_LINE} O pilar só muda o que o Hoje sugere. Praticar continua com tudo.</p>
    </div>
  );
}
