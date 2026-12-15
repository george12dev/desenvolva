"use client";
import { useApp } from "./app-context";
import { isHabitTest } from "@desenvolva/shared";
import { ExperimentSheet, HabitTest, NewExperiment, OutingReport, shortDay } from "./lab";
import { ago, Empty, Icon } from "./ui";
import { ThoughtSheet } from "./bestiary";

export function LabView() {
  const { state, sheet } = useApp();
  const planned = state.experiments.filter(e => e.status === "planejado").sort((a, b) => b.ts - a.ts);
  const done = state.experiments.filter(e => e.status === "concluido").sort((a, b) => (b.doneTs ?? 0) - (a.doneTs ?? 0));
  const sc: Record<string, number> = {};
  for (const e of state.experiments) for (const s of e.safety) sc[s] = (sc[s] || 0) + 1;
  const top = Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 6), mx = top[0]?.[1] ?? 1;
  const learned = done.filter(e => e.learning);
  return (
    <>
      <p className="mut sm" style={{ marginBottom: 14 }}>Transforme medos em perguntas e teste na vida real. O objetivo é aprender, não sentir menos ansiedade.</p>
      <div className="card glow" data-testid="lab-new"><h3>Novo experimento</h3><p className="mut sm" style={{ marginTop: 4 }}>Largue de propósito um hábito de proteção e confira se o que você teme acontece. Dá para planejar agora e registrar depois.</p>
        <div className="row wrap" style={{ marginTop: 12 }}><button className="btn pri" onClick={() => sheet(<HabitTest />)}><Icon n="plus" />Testar um hábito</button><button className="btn ghost sm" onClick={() => sheet(<NewExperiment />)}>Experimento completo (10 etapas)</button></div>
        <p className="xs dim" style={{ marginTop: 8 }}>Testar um hábito: 4 passos curtos.</p>
        <button className="link" style={{ marginTop: 10 }} onClick={() => sheet(<OutingReport />)}><Icon n="pen" /> Já saiu? Contar como foi</button></div>
      <div className="card flat" style={{ marginTop: 12 }}><div className="row wrap between"><div style={{ flex: 1, minWidth: 220 }}><h3 style={{ fontSize: 16 }}>Um pensamento apareceu?</h3><p className="mut sm" style={{ marginTop: 4 }}>Escreva o que pensou e responda em um minuto.</p></div><button className="btn" onClick={() => sheet(<ThoughtSheet />)}>Registrar pensamento</button></div></div>
      {planned.length > 0 && <><h2 className="sec-t">Planejados</h2><div className="grid2">{planned.map(e => (
        <div key={e.id} className="card mcard"><div className="row"><Icon n="flask" /><h3 style={{ flex: 1 }}>{e.situation}</h3></div><p className="mut sm">{e.plan}</p>
          <div className="row wrap"><button className="btn pri sm" onClick={() => sheet(isHabitTest(e) ? <HabitTest existing={e} /> : <NewExperiment existing={e} />)}>Registrar resultado</button><button className="btn ghost sm" onClick={() => sheet(<ExperimentSheet id={e.id} />)}>Detalhes</button></div>
          <p className="xs dim">{e.planDay ? `Para ${shortDay(e.planDay)}.` : `Planejado ${ago(e.ts)}. Sem prazo.`}</p></div>
      ))}</div></>}
      <h2 className="sec-t">Concluídos</h2>
      {done.length ? <div className="card"><div className="list">{done.map(e => (
        <button key={e.id} className="li" onClick={() => sheet(<ExperimentSheet id={e.id} />)}><span className="ic" style={{ color: "var(--gold)" }}><Icon n="flask" /></span><div className="tx"><b>{e.situation}</b><span>{e.learning || e.facts}</span></div><span className="dim xs" style={{ whiteSpace: "nowrap" }}>{ago(e.doneTs!)}</span></button>
      ))}</div></div> : <Empty>Nenhum experimento concluído ainda. O primeiro pode ser bem pequeno.</Empty>}
      <div className="grid2" style={{ marginTop: 16 }}>
        <div className="card"><h3 style={{ marginBottom: 10 }}>Como você mais se protege</h3>
          {top.length ? top.map(([k, v]) => <div key={k} className="hbar"><span>{k}</span><span className="t"><i style={{ width: `${(v / mx) * 100}%`, background: "var(--violet)" }} /></span><span className="v">{v}</span></div>) : <p className="mut sm">Aparecem aqui conforme você registra.</p>}</div>
        <div className="card"><h3 style={{ marginBottom: 6 }}>Aprendizados</h3>
          {learned.length ? <div className="list">{learned.slice(0, 5).map(e => <div key={e.id} className="li"><span className="ic gold"><Icon n="star" /></span><div className="tx"><b style={{ fontWeight: 400, whiteSpace: "normal" }}>“{e.learning}”</b></div></div>)}</div> : <p className="mut sm">Seus aprendizados ficam reunidos aqui.</p>}</div>
      </div>
      <p className="xs dim" style={{ marginTop: 14 }}>Lembrete: não temos acesso ao que os outros pensam. O laboratório separa o que você observou do que você interpretou.</p>
    </>
  );
}
