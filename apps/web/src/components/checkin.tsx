"use client";
/* Pergunta da quinzena: um cartão no Início a cada 2 semanas, e o histórico na Evolução.
   Sem XP, sem sequência e sem cobrança. "Agora não" só adia por alguns dias. */
import { CHECKIN_EVERY_DAYS, CHECKIN_HINT, CHECKIN_QUESTION, CHECKIN_SCALE, CHECKIN_SNOOZE_DAYS, checkinDue, checkinTrend, diaryDate, nextCheckin } from "@desenvolva/shared";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { track } from "@/lib/usage";
import { useApp } from "@/components/app-context";

const KEY = "desenvolva.quinzena";
const readSnooze = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };
const writeSnooze = (until: number) => { try { localStorage.setItem(KEY, String(until)); } catch { /* sem armazenamento: só não adia */ } };

function useSnooze(): [number | null, (until: number) => void] {
  const [until, set] = useState<number | null>(null);
  useEffect(() => { set(readSnooze()); }, []);
  return [until, (u: number) => { writeSnooze(u); set(u); }];
}

/** Cartão do Início. Some sozinho quando não é hora. */
export function CheckinCard() {
  const { state, run } = useApp();
  const [snooze, setSnooze] = useSnooze();
  const [picked, setPicked] = useState<number | null>(null);
  const list = state.checkins ?? [];
  if (snooze === null || !checkinDue(list, state.profile.createdAt, Date.now(), snooze)) return null;

  const answer = async (score: number) => {
    setPicked(score);
    const ok = await run(api("/checkins", { method: "POST", body: { score } }), "Anotado. Não existe resposta certa.");
    if (ok) { track("quinzena:respondida"); setSnooze(Date.now() + CHECKIN_EVERY_DAYS * 864e5); } else setPicked(null);
  };
  const later = () => { track("quinzena:agora-nao"); setSnooze(Date.now() + CHECKIN_SNOOZE_DAYS * 864e5); };

  return (
    <section className="card flat checkin" data-testid="checkin" aria-labelledby="checkin-q" style={{ marginTop: 14 }}>
      <p className="xs mut">Pergunta da quinzena · não vale XP</p>
      <h3 id="checkin-q" style={{ margin: "4px 0 4px", fontSize: 16 }}>{CHECKIN_QUESTION}</h3>
      <p className="sm mut" style={{ marginBottom: 10 }}>{CHECKIN_HINT}</p>
      <div className="scale" role="group" aria-label="De 0 (nada) a 10 (muito)">
        {Array.from({ length: 11 }, (_, n) => (
          <button key={n} type="button" className={`chip ${picked === n ? "sel" : ""}`} aria-pressed={picked === n} disabled={picked !== null} onClick={() => answer(n)}>{n}</button>
        ))}
      </div>
      <div className="row between" style={{ marginTop: 6 }}><span className="xs dim">{CHECKIN_SCALE[0]}</span><span className="xs dim">{CHECKIN_SCALE[1]}</span></div>
      <button type="button" className="link sm" style={{ marginTop: 10 }} onClick={later} disabled={picked !== null}>Agora não</button>
    </section>
  );
}

/** Histórico na Evolução: uma linha simples, sem meta nem nota "boa". */
export function CheckinHistory() {
  const { state } = useApp();
  const xs = [...(state.checkins ?? [])].sort((a, b) => a.ts - b.ts);
  const tz = state.profile.timezone;
  const W = 320, H = 120, P = 18;
  const x = (i: number) => xs.length < 2 ? W / 2 : P + (i * (W - 2 * P)) / (xs.length - 1);
  const y = (v: number) => P + ((10 - v) * (H - 2 * P)) / 10;
  const next = nextCheckin(xs, state.profile.createdAt);
  return (
    <div className="card" data-testid="checkin-history">
      <p className="sm mut" style={{ marginBottom: 8 }}>{CHECKIN_QUESTION} De 0 (nada) a 10 (muito). Não vale XP: é só para você ver como isso muda com o tempo.</p>
      {xs.length > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Respostas: ${xs.map(c => `${diaryDate(c.ts, tz)}, ${c.score}`).join("; ")}`} style={{ maxWidth: 520, display: "block" }}>
          {[0, 5, 10].map(v => <g key={v}><line x1={P} x2={W - P} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={0.12} /><text x={2} y={y(v) + 4} fontSize={9} fill="currentColor" fillOpacity={0.5}>{v}</text></g>)}
          {xs.length > 1 && <polyline fill="none" stroke="var(--blue, #7aa2f7)" strokeWidth={2} points={xs.map((c, i) => `${x(i)},${y(c.score)}`).join(" ")} />}
          {xs.map((c, i) => <circle key={c.id} cx={x(i)} cy={y(c.score)} r={3.5} fill="var(--blue, #7aa2f7)" />)}
        </svg>
      )}
      <p className="sm" style={{ marginTop: 8 }}>{checkinTrend(xs)}</p>
      {xs.length > 0 && xs[xs.length - 1]!.score >= 8 && <p className="sm mut" style={{ marginTop: 6 }}>Se está pesando muito, conversar com um psicólogo pode ajudar. O app continua aqui como apoio.</p>}
      <p className="xs dim" style={{ marginTop: 6 }}>{next > Date.now() ? `Próxima pergunta a partir de ${diaryDate(next, tz)}, no Início.` : "A pergunta está esperando no Início."}</p>
    </div>
  );
}
