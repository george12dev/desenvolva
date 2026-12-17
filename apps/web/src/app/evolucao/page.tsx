"use client";
import { areaProgress, counts, LIFE_AIM, PILLARS, pillarActions } from "@desenvolva/shared";
import { AreaBars } from "@/components/areas";
import { isWin } from "@/components/windows";
import { Shell } from "@/components/shell";
import { PredictionChart, RatingsChart } from "@/components/charts";
import { HAPPENED } from "@/components/lab";
import { YouNav } from "@/components/practice-nav";
import { ago, Empty, fmtD, Icon, localKey, PageHead, startOfDay } from "@/components/ui";
import { useEffect } from "react";
import { CheckinHistory } from "@/components/checkin";
import { MoodHistory } from "@/components/mood";
import { WatchHistory } from "@/components/watch";
import { useApp } from "@/components/app-context";

function Summary() {
  const { state, content, ACT } = useApp();
  const c = counts(state);
  const done = state.experiments.filter(e => e.status === "concluido").sort((a, b) => a.doneTs! - b.doneTs!);
  const social = state.completions.filter(d => ACT[d.activityId] && ["social", "show", "comercio", "rua", "trabalho", "academia"].includes(ACT[d.activityId].ctx)).length + c.experiments;
  const today = startOfDay(Date.now());
  const days = Array.from({ length: 28 }, (_, i) => today - (27 - i) * 864e5);
  const mindDays: Record<string, number> = {}, actDays: Record<string, boolean> = {};
  for (const m of state.mindfulness) mindDays[localKey(m.ts)] = (mindDays[localKey(m.ts)] || 0) + 1;
  for (const t of state.xp) if (t.src !== "mind") actDays[localKey(t.ts)] = true;
  const activeDays = days.filter(d => mindDays[localKey(d)] || actDays[localKey(d)]).length;
  const weeks = Array.from({ length: 8 }, (_, i) => { const end = today + 864e5 - (7 - i) * 7 * 864e5, start = end - 7 * 864e5; return { start, n: new Set(state.xp.filter(t => t.ts >= start && t.ts < end).map(t => t.src + t.ref + localKey(t.ts))).size }; });
  const wmx = Math.max(1, ...weeks.map(w => w.n));
  const ident: Record<string, number> = {}, tried: Record<string, number> = {};
  for (const e of state.experiments) for (const s of e.safety) { ident[s] = (ident[s] || 0) + 1; if (e.safetyDropped && e.status === "concluido") tried[s] = (tried[s] || 0) + 1; }
  const hc: Record<string, number> = {}; for (const e of done) if (e.happened) hc[e.happened] = (hc[e.happened] || 0) + 1;
  const learnings = [
    ...state.completions.filter(d => d.note).map(d => ({ ts: d.ts, t: d.note, s: ACT[d.activityId]?.name ?? "Atividade" })),
    ...done.filter(e => e.learning).map(e => ({ ts: e.doneTs!, t: e.learning, s: "Experimento: " + e.situation }))
  ].sort((a, b) => b.ts - a.ts);
  const rated = state.journal.filter(j => j.selfEsteem != null || j.confidence != null).length;
  const byPillar = pillarActions(state, content);
  const pmax = Math.max(1, ...Object.values(byPillar));
  // links antigos para /evolucao/#areas abrem "Mais detalhes" e rolam até as áreas
  useEffect(() => {
    if (location.hash !== "#areas") return;
    const d = document.querySelector<HTMLDetailsElement>("[data-testid=more-evolution]");
    if (d) { d.open = true; document.getElementById("areas")?.scrollIntoView(); }
  }, []);
  return (
    <>
      <div className="card flat" data-testid="life-aim" style={{ marginBottom: 12 }}><p className="xs mut"><Icon n="compass" /> Seu norte</p><p style={{ marginTop: 4 }}>{LIFE_AIM}</p></div>
      <div className="note" style={{ marginBottom: 16 }}>Estes registros são subjetivos e servem para você se observar com curiosidade. Não são avaliação clínica, não indicam gravidade nem “recuperação”.</div>
      <div className="stats">
        <div className="stat"><b>{c.experiments}</b><span>experimentos realizados</span></div>
        <div className="stat"><b>{c.mindfulness}</b><span>práticas de atenção plena</span></div>
        <div className="stat"><b>{social}</b><span>ações no mundo real</span></div>
        <div className="stat"><b>{c.learnings}</b><span>aprendizados registrados</span></div>
      </div>
      <div className="card" data-testid="pillar-actions" style={{ marginTop: 16 }}><h3 style={{ marginBottom: 10 }}>O que você fez em cada pilar</h3>
        {PILLARS.map(p => <div key={p.id} className="hbar" data-pillar={p.id}><span>{p.n} · {p.short}</span><span className="t"><i style={{ width: `${(byPillar[p.id] / pmax) * 100}%`, background: "var(--gold)" }} /></span><span className="v">{byPillar[p.id]}</span></div>)}
        <p className="xs dim" style={{ marginTop: 6 }}>Tarefas, desafios e experimentos de cada pilar. Só soma. Atenção plena, estoicismo e experimentos livres servem aos três.</p></div>
      <h2 className="sec-t">Seus experimentos</h2>
      <div className="grid2">
        <div className="card"><h3>O que imaginou x o que aconteceu</h3><p className="mut sm" style={{ margin: "4px 0 10px" }}>Quanto você acreditava no seu medo antes e depois de cada experimento.</p>
          {done.length ? <>
            <PredictionChart experiments={state.experiments} />
            <div className="row wrap xs mut" style={{ gap: 14, marginTop: 6 }}><span><span className="dot" style={{ background: "#a08ce6" }} /> Antes</span><span><span className="dot" style={{ background: "#e7c67e" }} /> Depois</span></div>
            <div style={{ marginTop: 12 }}>{Object.entries(hc).map(([k, v]) => <div key={k} className="hbar"><span>{HAPPENED[k]}</span><span className="t"><i style={{ width: `${(v / done.length) * 100}%`, background: "var(--blue)" }} /></span><span className="v">{v}</span></div>)}</div>
          </> : <Empty>Conclua um experimento para ver a comparação.</Empty>}</div>
        <div className="card"><h3 style={{ marginBottom: 6 }}>Hábitos de proteção</h3><p className="mut sm" style={{ marginBottom: 8 }}>O que você faz para se proteger, visto nos experimentos, e quantas vezes você experimentou soltar.</p>
          {Object.keys(ident).length ? <div className="list">{Object.entries(ident).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
            <div key={k} className="li" style={{ padding: "8px 0", flexWrap: "wrap", gap: "6px 8px" }}><div className="tx" style={{ flexBasis: "100%" }}><b style={{ fontWeight: 400 }}>{k}</b></div>
              <span className="chip">{v} identificado{v > 1 ? "s" : ""}</span><span className={`chip ${tried[k] ? "sel" : ""}`}>{tried[k] || 0} experimentado{(tried[k] || 0) === 1 ? "" : "s"}</span></div>
          ))}</div> : <p className="mut sm">Ainda sem registros.</p>}
          <p className="xs mut" style={{ marginTop: 8 }}>Nas tarefas, você também marcou {state.completions.filter(d => d.safety).length} reduções intencionais.</p></div>
      </div>
      <h2 className="sec-t">O que você leva</h2>
      {learnings.length ? <div className="card"><div className="list">{learnings.slice(0, 8).map((l, i) => (
        <div key={i} className="li" style={{ alignItems: "flex-start" }}><span className="ic gold"><Icon n="star" /></span><div className="tx"><b style={{ fontWeight: 400, whiteSpace: "normal" }}>{l.t}</b><span>{l.s} · {ago(l.ts)}</span></div></div>
      ))}</div></div> : <Empty>Seus aprendizados aparecem aqui.</Empty>}

      <details className="card flat more-ev" style={{ marginTop: 16 }} data-testid="more-evolution">
        <summary style={{ cursor: "pointer", minHeight: 32 }}><b>Mais detalhes</b> <span className="mut sm">áreas, dias com prática, semanas e notas do diário</span></summary>
        <div className="grid2" style={{ marginTop: 12 }}>
        <div className="card" id="areas"><h3 style={{ marginBottom: 10 }}>Suas áreas</h3>
          <AreaBars rows={areaProgress(state, content)} />
          <p className="xs dim" style={{ marginTop: 6 }}>Quantas vezes você já praticou cada área (em negrito, as escolhidas no Perfil). Só soma. Serve para ver o equilíbrio, não é nota.</p></div>
        <div className="card"><h3>Dias com prática</h3><p className="mut sm" style={{ margin: "4px 0 12px" }}>Últimas 4 semanas: {activeDays} {activeDays === 1 ? "dia" : "dias"} com alguma prática. Dias vazios não apagam nada.</p>
          <div className="cal" aria-label="Calendário de 28 dias">{days.map(d => { const m = mindDays[localKey(d)] || 0; return <i key={d} className={m >= 2 ? "m2" : m ? "m1" : actDays[localKey(d)] ? "a" : ""} title={fmtD(d)} />; })}</div>
          <div className="row wrap xs mut" style={{ gap: 14, marginTop: 10 }}><span><span className="dot" style={{ background: "rgba(160,140,230,.8)" }} /> Mindfulness</span><span><span className="dot" style={{ background: "rgba(122,162,247,.5)" }} /> Outras práticas</span></div></div>
        <div className="card"><h3 style={{ marginBottom: 12 }}>Atividades por semana</h3>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 140 }}>{weeks.map(w => (
            <div key={w.start} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, height: "100%", justifyContent: "flex-end" }}>
              <span className="xs mut">{w.n}</span><div style={{ width: "100%", maxWidth: 34, borderRadius: "8px 8px 3px 3px", height: `${Math.max(3, (w.n / wmx) * 100)}%`, background: "linear-gradient(180deg,#a08ce6,#7aa2f7)" }} />
              <span className="xs dim">{new Date(w.start).getDate()}/{new Date(w.start).getMonth() + 1}</span>
            </div>
          ))}</div></div>
        <div className="card"><h3>Registros de autoestima e confiança</h3><p className="mut sm" style={{ margin: "4px 0 10px" }}>Notas opcionais do diário, de 0 a 10. Oscilar é normal e não muda seu XP.</p>
          {rated >= 2 ? <>
            <RatingsChart journal={state.journal} />
            <div className="row wrap xs mut" style={{ gap: 14, marginTop: 6 }}><span><span className="dot" style={{ background: "#e0a3b8" }} /> Autoestima</span><span><span className="dot" style={{ background: "#d9b56a" }} /> Confiança</span></div>
          </> : <Empty>Adicione notas a dois registros do diário para ver a linha.</Empty>}</div>
        <WatchHistory />
        </div>
      </details>
      <h2 className="sec-t" id="conquistas">Conquistas</h2>
      <div className="ach">
        {content.achievements.map(a => (
          <div key={a.id} className={state.achievements[a.id] ? "" : "off"}>
            <span style={{ color: state.achievements[a.id] ? "var(--gold2)" : "var(--dim)" }}><Icon n={state.achievements[a.id] ? "trophy" : "lock"} /></span>
            <div><b>{a.name}</b><span>{a.desc}</span></div>
          </div>
        ))}
      </div>
      <h2 className="sec-t" id="humor">Como você esteve</h2>
      <MoodHistory />
      <h2 className="sec-t">Pergunta da quinzena</h2>
      <CheckinHistory />
      <details className="card flat" style={{ marginTop: 16 }}>
        <summary style={{ cursor: "pointer", minHeight: 32 }}><b>Histórico de XP</b> <span className="mut sm">({state.xp.length} transações, total {c.xp} XP)</span></summary>
        <div className="list" style={{ marginTop: 8 }}>{[...state.xp].sort((a, b) => b.ts - a.ts).slice(0, 80).map(t => (
          <div key={t.id} className="li" style={{ padding: "8px 0" }}><div className="tx"><b style={{ fontWeight: 400 }}>{t.label}</b><span>{new Date(t.ts).toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {content.xpTypes[t.type]?.label ?? t.type}</span></div><span className="xp">+{t.amount}</span></div>
        ))}</div>
        <p className="xs dim" style={{ marginTop: 8 }}>O XP só soma. Nada é retirado por pausas, dias difíceis ou atividades não feitas.</p>
      </details>
    </>
  );
}
/** Endereços antigos do personagem (/evolucao/?tab=personagem&win=...) para a Jornada com a janela aberta. */
function journeyUrl(win: string | null): string {
  return isWin(win) ? `/jornada/?win=${win}` : "/jornada/";
}
function Evolution() {
  const { state } = useApp();
  useEffect(() => {
    const q = new URLSearchParams(location.search), t = q.get("tab");
    if (t === "personagem" || t === "jornada") location.replace(journeyUrl(q.get("win")));
  }, []);
  return (
    <>
      <PageHead title="Você" sub="Evolução: um retrato do que você tem praticado e do caminho até aqui." />
      <YouNav current="evolucao" rpgHidden={state.profile.rpgHidden} />
      <h2 className="sr-only">Resumo</h2>
      <Summary />
    </>
  );
}
export default function Page() { return <Shell><Evolution /></Shell>; }
