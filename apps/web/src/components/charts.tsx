"use client";
/* Gráficos SVG desenhados no tamanho real do contêiner. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Experiment, JournalEntry } from "@desenvolva/shared";
import { fmtD } from "./ui";

function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setS({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, s] as const;
}

function Grid({ W, H, pl, pb, max, ticks }: { W: number; H: number; pl: number; pb: number; max: number; ticks: number[] }) {
  return <>{ticks.map(v => { const y = 10 + (H - 10 - pb) * (1 - v / max); return <g key={v}><line x1={pl} x2={W - 8} y1={y} y2={y} stroke="rgba(255,255,255,.07)" /><text x={pl - 6} y={y + 4} textAnchor="end" fontSize={12} fill="#97988f">{v}</text></g>; })}</>;
}

function Fig({ h, children }: { h: number; children: (w: number, h: number) => ReactNode }) {
  const [ref, s] = useSize();
  return <div className="fig" ref={ref} style={{ minHeight: h }}>{s.w > 0 && <svg viewBox={`0 0 ${s.w} ${s.h}`}>{children(s.w, s.h)}</svg>}</div>;
}

/** Quanto acreditava no medo antes (roxo) e depois (dourado) de cada experimento. */
export function PredictionChart({ experiments }: { experiments: Experiment[] }) {
  const ex = experiments.filter(e => e.status === "concluido" && e.beliefBefore != null).sort((a, b) => a.doneTs! - b.doneTs!).slice(-10);
  return (
    <Fig h={210}>{(W, H) => {
      if (!ex.length) return <text x={W / 2} y={H / 2} fill="#97988f" textAnchor="middle" fontSize={13}>Sem crenças registradas</text>;
      const pl = 34, pb = 26, ih = H - 10 - pb, step = (W - pl - 16) / ex.length, y = (v: number) => 10 + ih * (1 - v / 100);
      return <><Grid W={W} H={H} pl={pl} pb={pb} max={100} ticks={[0, 50, 100]} />{ex.map((e, i) => {
        const x = pl + step * (i + 0.5), a = e.beliefAfter ?? e.beliefBefore!;
        return <g key={e.id}>
          <line x1={x} x2={x} y1={y(e.beliefBefore!)} y2={y(a)} stroke="rgba(255,255,255,.25)" strokeWidth={2} />
          <circle cx={x} cy={y(e.beliefBefore!)} r={6} fill="#a08ce6"><title>{`${e.situation}: antes ${e.beliefBefore}`}</title></circle>
          <circle cx={x} cy={y(a)} r={6} fill="#e7c67e"><title>{`${e.situation}: depois ${a}`}</title></circle>
          {(W > 420 || i % 2 === 0) && <text x={x} y={H - 6} textAnchor="middle" fontSize={12} fill="#97988f">{fmtD(e.doneTs!)}</text>}
        </g>;
      })}</>;
    }}</Fig>
  );
}

/** Notas opcionais de autoestima e confiança ao longo do tempo. */
export function RatingsChart({ journal }: { journal: JournalEntry[] }) {
  const js = journal.filter(j => j.selfEsteem != null || j.confidence != null).sort((a, b) => a.ts - b.ts).slice(-20);
  return (
    <Fig h={190}>{(W, H) => {
      const pl = 30, pb = 26, ih = H - 10 - pb, t0 = js[0].ts, t1 = Math.max(js[js.length - 1].ts, t0 + 864e5);
      const x = (t: number) => pl + ((W - pl - 14) * (t - t0)) / (t1 - t0), y = (v: number) => 10 + ih * (1 - v / 10);
      const line = (k: "selfEsteem" | "confidence", col: string) => {
        const p = js.filter(j => j[k] != null);
        return <g key={k}><polyline fill="none" stroke={col} strokeWidth={2.2} strokeLinejoin="round" points={p.map(j => `${x(j.ts).toFixed(1)},${y(j[k]!).toFixed(1)}`).join(" ")} />{p.map(j => <circle key={j.id} cx={x(j.ts)} cy={y(j[k]!)} r={3.5} fill={col} />)}</g>;
      };
      return <><Grid W={W} H={H} pl={pl} pb={pb} max={10} ticks={[0, 5, 10]} />{line("selfEsteem", "#e0a3b8")}{line("confidence", "#d9b56a")}
        <text x={pl} y={H - 6} fontSize={12} fill="#97988f">{fmtD(t0)}</text><text x={W - 14} y={H - 6} fontSize={12} fill="#97988f" textAnchor="end">{fmtD(t1)}</text></>;
    }}</Fig>
  );
}
