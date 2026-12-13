"use client";
/* O que treinar agora, por área (spec docs/specs/o-que-treinar.md). */
import Link from "next/link";
import { areaProgress, areaToTrain, type AreaRow } from "@desenvolva/shared";
import { useApp } from "@/components/app-context";
import { ActivitySheet } from "@/components/sheets";
import { Icon } from "@/components/ui";
import { track } from "@/lib/usage";

/** Uma barra por área: total de práticas (só cresce). Escolhidas em negrito. */
export function AreaBars({ rows }: { rows: AreaRow[] }) {
  const mx = Math.max(1, ...rows.map(r => r.total));
  return <div data-testid="area-bars">{rows.map(r => (
    <div key={r.id} className="hbar"><span style={r.chosen ? { fontWeight: 700 } : undefined}>{r.short}</span><span className="t"><i style={{ width: `${(r.total / mx) * 100}%`, background: r.color }} /></span><span className="v">{r.total}</span></div>
  ))}</div>;
}

/** Cartão do Hoje: uma área, o porquê e um botão. As barras ficam recolhidas. */
export function TrainNow() {
  const { state, content, sheet } = useApp();
  const pick = areaToTrain(state, content);
  if (!pick) return null;
  const rows = areaProgress(state, content);
  const chosen = rows.filter(r => r.chosen);
  const { area, activity } = pick;
  return (
    <div className="card flat" data-testid="train-now" style={{ marginTop: 14 }}>
      <p className="xs mut">O que treinar agora</p>
      <b><span className="dot" style={{ background: area.color }} /> {area.short}</b>
      <p className="sm mut">{pick.reason}</p>
      {activity && <button className="btn pri" style={{ marginTop: 10 }} onClick={() => { track("hoje:area"); sheet(<ActivitySheet id={activity.id} />); }}>
        <Icon n="target" />{activity.name} ({activity.dur} min)
      </button>}
      <details style={{ marginTop: 10 }}>
        <summary className="link sm">Ver minhas áreas</summary>
        <div style={{ marginTop: 10 }}><AreaBars rows={chosen.length ? chosen : rows} /></div>
        <p className="xs dim" style={{ marginTop: 6 }}>Quantas vezes você já praticou cada área. Só soma, não é nota.{" "}
          {chosen.length ? <Link className="link" href="/evolucao/#areas">Ver todas</Link> : <Link className="link" href="/perfil/">Escolher minhas áreas</Link>}</p>
      </details>
    </div>
  );
}
