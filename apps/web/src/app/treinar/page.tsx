"use client";
import { actionProofs, NEW_MODULES, recommend } from "@desenvolva/shared";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useTab } from "@/lib/use-tab";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { TabPanel } from "@/components/tabs";
import { PracticeNav } from "@/components/practice-nav";
import { ActCard, ActivitySheet, InventorySheet, JournalSheet, LessonSheet } from "@/components/sheets";
import { MindPlayer } from "@/components/mind";
import { NewExperiment, OutingReport } from "@/components/lab";
import { ThoughtSheet } from "@/components/bestiary";
import { unlockSound } from "@/lib/voice";
import { Ladder } from "@/components/ladder";
import { ago, DIFF, Empty, Icon, PageHead, SkillIcon, startOfDay } from "@/components/ui";

const TABS = ["missoes", "mindfulness", "autoestima"] as const;
const ITEMS: [typeof TABS[number], string][] = [["missoes", "Tarefas"], ["mindfulness", "Atenção plena"], ["autoestima", "Autoestima"]];

function Missions() {
  const { state, content, ACT, SK, sheet, run } = useApp();
  const [fs, setFs] = useState("");
  const reroll = () => run(api("/me/reroll", { method: "POST" }));
  const active = state.quests.filter(q => q.status === "active" && ACT[q.activityId]);
  const later = state.quests.filter(q => q.status === "later" && ACT[q.activityId]);
  const all = content.activities.filter(a => !fs || a.skills.includes(fs as never));
  return (
    <>
      {/* as duas ações do Laboratório mais usadas, à vista (docs/specs/trilhas-a-vista.md) */}
      <div className="card flat" data-testid="practice-quick" style={{ marginBottom: 22 }}>
        <p className="xs mut">De Experimentos</p>
        <div className="row wrap" style={{ marginTop: 8 }}>
          <button className="btn" onClick={() => sheet(<ThoughtSheet />)}><Icon n="pen" />Registrar pensamento</button>
          <button className="btn" onClick={() => sheet(<NewExperiment />)}><Icon n="flask" />Novo experimento</button>
          <button className="btn" onClick={() => sheet(<OutingReport />)}><Icon n="pen" />Contar como foi uma saída</button>
        </div>
      </div>
      {/* escada de desafios no topo (docs/specs/escada-de-desafios.md) */}
      <div className="card" style={{ marginBottom: 22 }}>
        <div className="row" style={{ marginBottom: 4 }}><Icon n="step" /><h2 style={{ margin: 0 }}>Sua escada de desafios</h2></div>
        <Ladder />
      </div>
      {active.length > 0 && <><h2 className="sec-t" style={{ marginTop: 0 }}>Em andamento</h2><div className="grid2">{active.map(q => <ActCard key={q.activityId} a={ACT[q.activityId]} />)}</div></>}
      <div className="hd" style={{ marginTop: active.length ? 26 : 0 }}><h2>Sugestões de tarefas</h2><button className="link" onClick={reroll}><Icon n="shuffle" /> Trocar sugestões</button></div>
      <div className="grid2">{recommend(state, content, "diaria", 2).map((a, i) => <ActCard key={a.id} a={a} primary={i === 0} />)}</div>
      <h2 className="sec-t">Da semana</h2>
      <div className="grid2">{recommend(state, content, "semanal", 1).map(a => <ActCard key={a.id} a={a} />)}</div>
      {later.length > 0 && <><h2 className="sec-t">Para depois</h2><div className="card"><div className="list">{later.map(q => { const a = ACT[q.activityId]; return (
        <div key={a.id} className="li"><SkillIcon skill={SK[a.skills[0]]} size={36} /><div className="tx"><b>{a.name}</b><span>Guardada {ago(q.ts)}. Sem prazo.</span></div><button className="btn sm" onClick={() => run(api(`/quests/${a.id}`, { method: "PUT", body: { status: "active" } }), `Tarefa retomada: ${a.name}`)}>Retomar</button></div>
      ); })}</div></div></>}
      <details className="more" style={{ marginTop: 26 }}>
        <summary>Todos os desafios, com filtro por dificuldade e lugar</summary>
        <div style={{ marginTop: 14 }}><Challenges /></div>
      </details>
      <details className="more">
        <summary>Comunicação, corpo, autocompaixão e valores</summary>
        <div style={{ marginTop: 14 }}><NewAreas /></div>
      </details>
      <details className="more">
        <summary>Todas as tarefas ({content.activities.length})</summary>
        <div style={{ marginTop: 14 }}>
      <div className="chips" style={{ marginBottom: 12 }}>
        <button className={`chip ${!fs ? "sel" : ""}`} onClick={() => setFs("")}>Todas</button>
        {content.skills.map(s => <button key={s.id} className={`chip ${fs === s.id ? "sel" : ""}`} onClick={() => setFs(s.id)}><span className="dot" style={{ background: s.color }} />{s.short}</button>)}
      </div>
      <div className="card"><div className="list">{all.map(a => (
        <button key={a.id} className="li" onClick={() => sheet(<ActivitySheet id={a.id} />)}>
          <SkillIcon skill={SK[a.skills[0]]} size={36} />
          <div className="tx"><b>{a.name}{state.profile.favorites.includes(a.id) && <> <span className="gold"><Icon n="star" /></span></>}</b><span>{a.dur} min · {DIFF[a.diff]} · {a.period === "diaria" ? "diária" : "semanal"}</span></div>
          <span className="xp">+{state.profile.xpConfig[a.type]}</span>
        </button>
      ))}</div></div>
        </div>
      </details>
    </>
  );
}

/** Áreas novas (docs/specs/novas-areas.md): um filtro por área e as tarefas dela. Fica recolhido. */
function NewAreas() {
  const { content } = useApp();
  const mods = Object.entries(NEW_MODULES) as [string, string][];
  const [m, setM] = useState(mods[0]![0]);
  const list = content.activities.filter(a => a.module === m);
  return (
    <>
      <div className="chips" style={{ marginBottom: 12 }}>{mods.map(([id, name]) => <button key={id} className={`chip ${m === id ? "sel" : ""}`} aria-pressed={m === id} onClick={() => setM(id)}>{name}</button>)}</div>
      {list.length ? <div className="grid2">{list.map(a => <ActCard key={a.id} a={a} />)}</div> : <Empty>As tarefas desta área chegam em breve.</Empty>}
    </>
  );
}

function Mind() {
  const { state, content, SK, sheet } = useApp();
  const wk = state.mindfulness.filter(m => m.ts > Date.now() - 7 * 864e5).length;
  return (
    <>
      <div className="note" style={{ marginBottom: 16 }}>Mindfulness aqui não é para esvaziar a mente nem garantir relaxamento. É perceber o que acontece e escolher para onde levar a atenção. Se a mente fugir, voltar é a prática.</div>
      <div className="grid2">{content.practices.map(m => (
        <div key={m.id} className="card mcard">
          <div className="row" style={{ alignItems: "flex-start" }}><SkillIcon skill={SK[m.skills[0]]} /><div style={{ flex: 1 }}><h3>{m.name}</h3><p className="mut sm" style={{ marginTop: 4 }}>{m.goal}</p></div></div>
          <div className="row wrap">{[2, 5, 10].map(d => <button key={d} className={`btn ${d === 5 ? "blue" : ""} sm`} onClick={() => { unlockSound(); sheet(<MindPlayer id={m.id} mins={d} />); }}><Icon n="play" />{d} min</button>)}</div>
        </div>
      ))}</div>
      <p className="sm mut" style={{ marginTop: 16 }}>{state.mindfulness.length} práticas registradas, {wk} nos últimos 7 dias. {content.lessons.some(l => l.id === "l7") && <button className="link" onClick={() => sheet(<LessonSheet id="l7" />)}>Por que não é sobre relaxar?</button>}</p>
    </>
  );
}

function Challenges() {
  const { content } = useApp();
  const [diff, setDiff] = useState(0), [ctx, setCtx] = useState("");
  const list = content.activities.filter(a => (a.challenge || a.module === "A") && (!diff || a.diff === diff) && (!ctx || a.ctx === ctx));
  return (
    <>
      <p className="mut sm" style={{ marginBottom: 14 }}>Desafios graduais de confiança, espontaneidade e atenção externa. Você escolhe a dificuldade e o contexto. Comece pelo que parecer possível, não pelo que parecer heroico.</p>
      <div className="chips" style={{ marginBottom: 8 }}>{([[0, "Qualquer dificuldade"], [1, "Leve"], [2, "Moderada"], [3, "Intensa"]] as const).map(([v, l]) => <button key={v} className={`chip ${diff === v ? "sel" : ""}`} onClick={() => setDiff(v)}>{l}</button>)}</div>
      <div className="chips" style={{ marginBottom: 16 }}>
        <button className={`chip ${!ctx ? "sel" : ""}`} onClick={() => setCtx("")}>Qualquer lugar</button>
        {Object.entries(content.contexts).filter(([k]) => k !== "casa").map(([k, l]) => <button key={k} className={`chip ${ctx === k ? "sel" : ""}`} onClick={() => setCtx(k)}>{l}</button>)}
      </div>
      {list.length ? <div className="grid2">{list.map(a => <ActCard key={a.id} a={a} />)}</div> : <Empty>Nenhum desafio com esses filtros. Tente outra combinação.</Empty>}
      <p className="xs dim" style={{ marginTop: 14 }}>Não é preciso forçar contato visual nem procurar pessoas. Se algo parecer intenso demais, escolha uma versão menor. Isso também é progresso.</p>
    </>
  );
}

/** Provas do que você fez (docs/specs/pilares-escolhidos.md): o app junta sozinho experimentos e desafios feitos. */
function Proofs() {
  const { state, content } = useApp();
  const [all, setAll] = useState(false);
  const list = actionProofs(state, content);
  const shown = all ? list : list.slice(0, 5);
  return (
    <div className="card flat proofs" data-testid="proofs" style={{ marginTop: 16 }}>
      <h3 style={{ fontSize: 15 }}>Provas do que você fez</h3>
      <p className="xs dim" style={{ margin: "4px 0 8px" }}>Coisas que você fez de verdade, mesmo sem se sentir pronto. O app junta sozinho.</p>
      {list.length ? <div className="list">{shown.map(x => (
        <div key={x.kind + x.id} className="li" style={{ padding: "8px 0", alignItems: "flex-start" }}><span className="ic"><Icon n={x.kind === "experimento" ? "flask" : "target"} /></span>
          <div className="tx"><b style={{ fontWeight: 400, whiteSpace: "normal" }}>{x.text}</b><span>{x.kind === "experimento" ? "Experimento" : "Desafio"} · {ago(x.ts)}{x.detail ? ` · ${x.detail}` : ""}</span></div></div>
      ))}</div> : <p className="dim sm">Quando você concluir um experimento ou um desafio, ele aparece aqui.</p>}
      {list.length > 5 && <button className="link sm" style={{ marginTop: 6 }} onClick={() => setAll(!all)}>{all ? "Mostrar menos" : `Ver todas (${list.length})`}</button>}
    </div>
  );
}

function Esteem() {
  const { state, content, sheet, run } = useApp();
  const dayN = Math.floor(startOfDay(Date.now()) / 864e5);
  const prompt = content.reflections[dayN % Math.max(1, content.reflections.length)] ?? "";
  const recent = [...state.journal].sort((a, b) => b.ts - a.ts).slice(0, 4);
  return (
    <>
      <div className="card glow"><p className="mut xs">Reflexão de hoje</p><p className="quote" style={{ margin: "6px 0 14px" }}>{prompt}</p>
        <div className="row wrap"><button className="btn pri sm" onClick={() => sheet(<JournalSheet prompt={prompt} />)}>Responder</button><button className="btn ghost sm" onClick={() => sheet(<JournalSheet />)}>Registro livre no diário</button></div></div>
      <div className="hd" style={{ marginTop: 26 }}><h2>Inventário de Valor</h2><button className="btn blue sm" onClick={() => sheet(<InventorySheet />)}><Icon n="plus" />Adicionar</button></div>
      <p className="mut sm" style={{ marginBottom: 12 }}>Um lugar para lembrar do que tem valor em você, sem depender de aparência ou aprovação. {state.inventory.length} itens.</p>
      <div className="grid2">{content.inventoryCats.map(c => { const items = state.inventory.filter(i => i.category === c.id); return (
        <div key={c.id} className="card flat">
          <div className="hd" style={{ marginBottom: 8 }}><h3 style={{ fontSize: 15 }}>{c.label}</h3><button className="iconbtn" style={{ width: 36, height: 36 }} onClick={() => sheet(<InventorySheet cat={c.id} />)} aria-label={`Adicionar em ${c.label}`}><Icon n="plus" /></button></div>
          {items.length ? <div className="list">{items.map(i => (
            <div key={i.id} className="li" style={{ padding: "8px 0" }}><div className="tx"><b style={{ fontWeight: 400 }}>{i.text}</b></div><button className="iconbtn" style={{ width: 36, height: 36, border: 0, background: "none" }} onClick={() => run(api(`/inventory/${i.id}`, { method: "DELETE" }))} aria-label="Remover"><Icon n="x" /></button></div>
          ))}</div> : <p className="dim sm">{c.hint}</p>}
        </div>
      ); })}</div>
      <Proofs />
      <h2 className="sec-t">Diário de autoestima e confiança</h2>
      {recent.length ? <div className="card"><div className="list">{recent.map(j => (
        <div key={j.id} className="li" style={{ alignItems: "flex-start" }}><span className="ic" style={{ color: "var(--violet)" }}><Icon n="pen" /></span>
          <div className="tx"><b style={{ fontWeight: 400, whiteSpace: "normal" }}>{j.text}</b><span>{ago(j.ts)}{j.prompt ? " · " + j.prompt : ""}{j.selfEsteem != null ? ` · autoestima ${j.selfEsteem}/10` : ""}{j.confidence != null ? ` · confiança ${j.confidence}/10` : ""}</span></div></div>
      ))}</div></div> : <Empty>Seus registros aparecem aqui.</Empty>}
      <h3 style={{ margin: "22px 0 10px" }}>Outras perguntas para refletir</h3>
      <div className="card flat"><div className="list">{content.reflections.filter(r => r !== prompt).slice(0, 5).map(r => (
        <button key={r} className="li" onClick={() => sheet(<JournalSheet prompt={r} />)}><span className="ic"><Icon n="pen" /></span><div className="tx"><b style={{ fontWeight: 400, whiteSpace: "normal" }}>{r}</b></div></button>
      ))}</div></div>
    </>
  );
}

function Train() {
  const [tab, setTab] = useTab("missoes", TABS);
  // o Laboratório tem página própria dentro de Praticar; links antigos (?tab=laboratorio) vão para lá
  useEffect(() => { if (new URLSearchParams(location.search).get("tab") === "laboratorio") location.replace("/laboratorio/"); }, []);
  return (
    <>
      <PageHead title="Praticar" sub="Para fazer por conta própria, quando quiser. Nada aqui é obrigatório." />
      <PracticeNav current={tab} onLocal={setTab} />
      <TabPanel key={tab} tab={tab} label={ITEMS.find(([k]) => k === tab)![1]}>{tab === "missoes" ? <Missions /> : tab === "mindfulness" ? <Mind /> : <Esteem />}</TabPanel>
    </>
  );
}
export default function Page() { return <Shell><Train /></Shell>; }
