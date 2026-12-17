"use client";
/* "Quanto você ficou se vigiando?" (docs/specs/quanto-me-vigiei.md): escala opcional ao concluir um desafio
   de atenção, e a linha na Evolução. Sem XP, sem meta, sem nota "boa". */
import { diaryDate, WATCH_HINT, WATCH_QUESTION, WATCH_SCALE, watchSeries, watchTrend } from "@desenvolva/shared";
import { useApp } from "./app-context";

/** Escala 0–10 dentro da folha de concluir. Tocar de novo no mesmo número desmarca. */
export function WatchScale({ value, onChange }: { value: number | null; onChange: (v: number | null) => void }) {
  return (
    <fieldset className="f" data-testid="watch-scale" style={{ border: 0, padding: 0, margin: 0 }}>
      <legend style={{ marginBottom: 4 }}>{WATCH_QUESTION} (opcional)</legend>
      <span className="xs mut" style={{ display: "block", marginBottom: 8 }}>{WATCH_HINT}</span>
      <div className="scale" role="group" aria-label="De 0 (nada) a 10 (o tempo todo)">
        {Array.from({ length: 11 }, (_, n) => (
          <button key={n} type="button" className={`chip ${value === n ? "sel" : ""}`} aria-pressed={value === n} onClick={() => onChange(value === n ? null : n)}>{n}</button>
        ))}
      </div>
      <div className="row between" style={{ marginTop: 6 }}><span className="xs dim">{WATCH_SCALE[0]}</span><span className="xs dim">{WATCH_SCALE[1]}</span></div>
    </fieldset>
  );
}

/** Cartão da Evolução: uma linha simples com as respostas e uma frase. */
export function WatchHistory() {
  const { state } = useApp();
  const xs = watchSeries(state.completions);
  const tz = state.profile.timezone;
  const W = 320, H = 120, P = 18;
  const x = (i: number) => xs.length < 2 ? W / 2 : P + (i * (W - 2 * P)) / (xs.length - 1);
  const y = (v: number) => P + ((10 - v) * (H - 2 * P)) / 10;
  // a pergunta está desligada (docs/specs/simplificar.md): o cartão só aparece para quem já tem respostas
  if (!xs.length) return null;
  return (
    <div className="card" data-testid="watch-history">
      <h3>Quanto você se vigiou</h3>
      <p className="mut sm" style={{ margin: "4px 0 10px" }}>Sua resposta ao concluir os desafios de atenção, de 0 (nada) a 10 (o tempo todo). Não vale XP: é só para você ver se o vigiar diminui.</p>
      {xs.length > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Respostas: ${xs.map(c => `${diaryDate(c.ts, tz)}, ${c.value}`).join("; ")}`} style={{ maxWidth: 520, display: "block" }}>
          {[0, 5, 10].map(v => <g key={v}><line x1={P} x2={W - P} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.12} /><text x={2} y={y(v) + 4} fontSize={9} fill="currentColor" fillOpacity={0.5}>{v}</text></g>)}
          {xs.length > 1 && <polyline fill="none" stroke="var(--teal)" strokeWidth={2} points={xs.map((c, i) => `${x(i)},${y(c.value)}`).join(" ")} />}
          {xs.map((c, i) => <circle key={c.ts} cx={x(i)} cy={y(c.value)} r={3.5} fill="var(--teal)" />)}
        </svg>
      )}
      <p className="sm" style={{ marginTop: 8 }}>{watchTrend(state.completions)}</p>
    </div>
  );
}
