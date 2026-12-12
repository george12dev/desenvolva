"use client";
/* Folhas (modais) de detalhe e formulários. */
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { initialName, skillLevel, skillPoints, SKILL_STEP, regionsOpen, type Activity, type SkillId } from "@desenvolva/shared";
import { act, api } from "@/lib/api";
import { useApp } from "./app-context";
import { ago, Bar, DIFF, Diff, Feed, Icon, SkillChips, SkillIcon } from "./ui";
import { NewExperiment } from "./lab";
import { StepSkill } from "./skill-hint";

import { GearTips } from "./equipment";

export const MODULES: Record<string, string> = { A: "Atenção externa", B: "Mindfulness", C: "TCC e experimentos", D: "Autoestima", E: "Confiança e espontaneidade", F: "Autonomia e estoicismo" };

/* ---------- cartão de missão ---------- */
export function ActCard({ a, primary, reroll }: { a: Activity; primary?: boolean; reroll?: () => void }) {
  const { state, SK, sheet, run } = useApp();
  const q = state.quests.find(x => x.activityId === a.id);
  const xp = state.profile.xpConfig?.[a.type] ?? 0;
  return (
    <div className="card mcard fade-in">
      <div className="row" style={{ alignItems: "flex-start" }}><SkillIcon skill={SK[a.skills[0]]} /><div style={{ flex: 1 }}><h3>{a.name}</h3><p className="mut sm" style={{ marginTop: 4 }}>{a.desc}</p></div></div>
      <div className="meta"><span className="chip"><Icon n="clock" />{a.dur} min</span><span className="chip"><Diff d={a.diff} /> {DIFF[a.diff]}</span><span className="chip">{a.period === "diaria" ? "Diária" : "Semanal"}</span><span className="chip gold">+{xp} XP</span></div>
      <div className="row wrap">
        <button className={`btn ${primary ? "pri" : "blue"} sm`} onClick={() => sheet(<ActivitySheet id={a.id} />)}>{primary ? "Ver tarefa" : "Ver"}</button>
        {q?.status === "active" ? (
          <>
            <button className="btn sm" onClick={() => sheet(<CompleteSheet id={a.id} />)}><Icon n="check" />Concluir</button>
            <button className="btn ghost sm" onClick={() => run(api(`/quests/${a.id}`, { method: "PUT", body: { status: "later" } }), "Guardada para depois. Sem prazo, sem penalidade.")}>Depois</button>
          </>
        ) : (
          <button className="btn sm" onClick={() => run(api(`/quests/${a.id}`, { method: "PUT", body: { status: "active" } }), `Tarefa aceita: ${a.name}`)}>{q ? "Retomar" : <><Icon n="plus" />Aceitar</>}</button>
        )}
        {reroll && <button className="btn ghost sm" onClick={reroll}><Icon n="shuffle" />Trocar</button>}
      </div>
    </div>
  );
}

export function ActivitySheet({ id }: { id: string }) {
  const { ACT, SK, state, sheet, run, savePrefs, closeSheet } = useApp();
  const router = useRouter();
  const a = ACT[id];
  if (!a) return <p>Atividade não encontrada.</p>;
  const q = state.quests.find(x => x.activityId === id);
  const fav = state.profile.favorites.includes(id);
  const x = state.profile.xpConfig;
  const doneN = state.completions.filter(d => d.activityId === id).length;
  const setQuest = (status: "active" | "later") => run(api(`/quests/${id}`, { method: "PUT", body: { status } }), status === "active" ? `Tarefa aceita: ${a.name}` : "Guardada para depois. Sem prazo, sem penalidade.").then(closeSheet);
  return (
    <>
      <div className="row" style={{ marginBottom: 10 }}><SkillIcon skill={SK[a.skills[0]]} size={44} /><div><p className="xs mut">{MODULES[a.module]}</p><h2>{a.name}</h2></div></div>
      <div className="chips" style={{ marginBottom: 14 }}><SkillChips ids={a.skills} skills={SK} /><span className="chip"><Icon n="clock" />{a.dur} min</span><span className="chip"><Diff d={a.diff} /> {DIFF[a.diff]}</span><span className="chip">{a.period === "diaria" ? "Diária" : "Semanal"}</span></div>
      <p className="mut">{a.desc}</p>
      <div className="note" style={{ margin: "14px 0" }}><b style={{ color: "var(--ink)" }}>Objetivo:</b> {a.goal}</div>
      <StepSkill kind="activity" id={id} />
      <h3 style={{ marginBottom: 8 }}>Como fazer</h3>
      <ol className="steps">{a.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      <GearTips context={a.ctx === "casa" ? "any" : "social"} />
      <p className="xs dim" style={{ marginTop: 12 }}>Recompensa: +{x[a.type]} XP por participar{a.safety ? `, +${x.seguranca} se reduzir um comportamento de segurança` : ""}, +{x.aprendizado} ao registrar um aprendizado.{doneN ? ` Você já fez ${doneN}×.` : ""}</p>
      <div className="row wrap" style={{ marginTop: 18 }}>
        {a.lab && <button className="btn blue" onClick={() => sheet(<NewExperiment />)}>Abrir Laboratório</button>}
        {a.inventory && <button className="btn blue" onClick={() => { closeSheet(); router.push("/treinar/?tab=autoestima"); }}>Abrir Inventário</button>}
        <button className="btn pri" onClick={() => sheet(<CompleteSheet id={id} />)}><Icon n="check" />Concluir</button>
        {(!q || q.status === "later") && <button className="btn" onClick={() => setQuest("active")}>{q ? "Retomar" : "Aceitar tarefa"}</button>}
        {(!q || q.status === "active") && <button className="btn ghost" onClick={() => setQuest("later")}>Deixar para depois</button>}
        <button className="btn ghost" aria-pressed={fav} onClick={() => savePrefs({ favorites: fav ? state.profile.favorites.filter(f => f !== id) : [...state.profile.favorites, id] })}><Icon n="star" />{fav ? "Preferida" : "Marcar como preferida"}</button>
      </div>
    </>
  );
}

export function CompleteSheet({ id }: { id: string }) {
  const { ACT, reward } = useApp();
  const a = ACT[id];
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true);
    const f = new FormData(e.currentTarget);
    await reward(act(`/activities/${id}/complete`, { note: String(f.get("note") || "").trim(), safety: f.has("safety"), repeat: f.has("repeat") }), "Participação registrada.", { ask: a.ctx === "casa" ? "casa" : "social" });
    setBusy(false);
  };
  return (
    <>
      <h2>{a.name}</h2>
      <p className="mut sm" style={{ marginBottom: 16 }}>Participar já é o que conta. Sentir ansiedade durante não diminui nada.</p>
      <form className="stack" onSubmit={submit}>
        <label className="f">O que você aprendeu ou percebeu? (opcional)<textarea name="note" placeholder="Ex.: o desconforto apareceu e eu continuei a caminhada." /></label>
        {a.safety && <label className="check"><input type="checkbox" name="safety" /><span>Reduzi intencionalmente um comportamento de segurança<br /><span className="xs mut">Ex.: deixei de ajustar a postura, guardei o celular, não disfarcei o olhar.</span></span></label>}
        <label className="check"><input type="checkbox" name="repeat" /><span>Quero repetir esta atividade outras vezes</span></label>
        <button className="btn pri full" type="submit" disabled={busy}>Registrar participação</button>
      </form>
    </>
  );
}

/* ---------- atributos, regiões, conteúdos ---------- */
export function SkillSheet({ id }: { id: SkillId }) {
  const { SK, state, content, sheet } = useApp();
  const s = SK[id], pts = skillPoints(state)[id], l = skillLevel(pts);
  const hist = state.xp.filter(t => t.skills.includes(id)).sort((a, b) => b.ts - a.ts).slice(0, 6);
  const acts = content.activities.filter(a => a.skills.includes(id)).slice(0, 6);
  const cont: { id: string; t: string; open: () => void }[] = [
    ...content.lessons.filter(x => x.skills.includes(id)).map(x => ({ id: x.id, t: x.title, open: () => sheet(<LessonSheet id={x.id} />) })),
    ...content.stoic.filter(x => x.skills.includes(id)).map(x => ({ id: x.id, t: `${x.author}: ${x.concept}`, open: () => sheet(<StoicSheet id={x.id} />) }))
  ].slice(0, 6);
  return (
    <>
      <div className="row" style={{ marginBottom: 12 }}><SkillIcon skill={s} size={48} /><div><h2>{s.name}</h2><p className="mut sm">Nível {l.lv} · {pts} pontos de prática</p></div></div>
      <p className="mut">{s.desc}</p>
      <div style={{ margin: "14px 0 4px" }}><Bar pct={l.pct} color={s.color} /></div>
      <p className="xs dim">{Math.round(SKILL_STEP - (pts % SKILL_STEP))} pontos até o nível {l.lv + 1}. Indicador lúdico, não clínico.</p>
      <h3 style={{ margin: "18px 0 6px" }}>Histórico</h3><Feed items={hist} skills={SK} />
      <h3 style={{ margin: "18px 0 6px" }}>Atividades relacionadas</h3>
      <div className="list">{acts.map(a => <button key={a.id} className="li" onClick={() => sheet(<ActivitySheet id={a.id} />)}><div className="tx"><b>{a.name}</b><span>{a.dur} min · {DIFF[a.diff]}</span></div><Icon n="arrow" /></button>)}</div>
      <h3 style={{ margin: "18px 0 6px" }}>Conteúdos relacionados</h3>
      <div className="list">{cont.map(x => <button key={x.id} className="li" onClick={x.open}><span className="ic"><Icon n="book" /></span><div className="tx"><b>{x.t}</b></div>{state.reads[x.id] && <span className="gold"><Icon n="check" /></span>}</button>)}</div>
    </>
  );
}

export function RegionSheet({ id }: { id: string }) {
  const { content, state, SK, sheet, closeSheet } = useApp();
  const router = useRouter();
  const g = content.regions.find(r => r.id === id)!;
  const on = regionsOpen(state, content)[id];
  const i = content.regions.indexOf(g);
  const acts = content.activities.filter(a => a.skills[0] === g.skill || (id === "horizonte" && a.diff === 3)).slice(0, 4);
  const go = (href: string) => { closeSheet(); router.push(href); };
  return (
    <>
      <p className="xs mut">Região {i + 1} · {on ? "explorando" : "ainda não explorada"}</p>
      <h2>{g.name}</h2>
      <p className="mut" style={{ margin: "8px 0 14px" }}>{g.desc}</p>
      <div className="note"><b style={{ color: "var(--ink)" }}>O que explorar:</b> {g.explore}{!on && <><br />{g.unlock}</>}</div>
      <h3 style={{ margin: "18px 0 6px" }}>Por onde começar</h3>
      <div className="list">
        {acts.map(a => <button key={a.id} className="li" onClick={() => sheet(<ActivitySheet id={a.id} />)}><SkillIcon skill={SK[a.skills[0]]} size={36} /><div className="tx"><b>{a.name}</b><span>{a.dur} min · {DIFF[a.diff]}</span></div><Icon n="arrow" /></button>)}
        {id === "floresta" && <button className="li" onClick={() => go("/treinar/?tab=mindfulness")}><span className="ic"><Icon n="wave" /></span><div className="tx"><b>Práticas de mindfulness</b></div><Icon n="arrow" /></button>}
        {id === "templo" && <button className="li" onClick={() => go("/biblioteca/?tab=estoicismo")}><span className="ic"><Icon n="book" /></span><div className="tx"><b>Biblioteca estoica</b></div><Icon n="arrow" /></button>}
        {id === "montanhas" && <button className="li" onClick={() => sheet(<NewExperiment />)}><span className="ic"><Icon n="flask" /></span><div className="tx"><b>Novo experimento</b></div><Icon n="arrow" /></button>}
      </div>
      <p className="xs dim" style={{ marginTop: 12 }}>Regiões são etapas narrativas. Você pode praticar qualquer coisa, em qualquer ordem.</p>
    </>
  );
}

function ReadButton({ id }: { id: string }) {
  const { state, reward } = useApp();
  if (state.reads[id]) return <p className="sm gold"><Icon n="check" /> Estudado {ago(state.reads[id])}</p>;
  return <button className="btn pri full" onClick={() => reward(act(`/reads/${id}`), "Conteúdo estudado.")}>Marcar como estudado · +{state.profile.xpConfig.leitura} XP</button>;
}

export function LessonSheet({ id }: { id: string }) {
  const { LS, content, sheet } = useApp();
  const l = LS[id];
  if (!l) return <p>Conteúdo não encontrado.</p>;
  const rel = content.activities.filter(a => a.skills.some(s => l.skills.includes(s)) && a.module === l.module).slice(0, 3);
  return (
    <>
      <p className="xs mut">{MODULES[l.module]} · {l.mins} min</p><h2>{l.title}</h2>
      <div className="stack" style={{ margin: "14px 0", gap: 12 }}>{l.body.map((p, i) => <p key={i}>{p}</p>)}</div>
      <div className="note"><b style={{ color: "var(--ink)" }}>Experimente:</b> {l.tryIt}</div>
      {rel.length > 0 && <><h3 style={{ margin: "18px 0 6px" }}>Atividades relacionadas</h3><div className="list">{rel.map(a => <button key={a.id} className="li" onClick={() => sheet(<ActivitySheet id={a.id} />)}><div className="tx"><b>{a.name}</b></div><Icon n="arrow" /></button>)}</div></>}
      <div style={{ marginTop: 18 }}><ReadButton id={id} /></div>
    </>
  );
}

export function StoicSheet({ id }: { id: string }) {
  const { ST, sheet } = useApp();
  const s = ST[id];
  if (!s) return <p>Conteúdo não encontrado.</p>;
  return (
    <>
      <p className="xs mut">{s.author}</p><h2>{s.concept}</h2>
      <div className="stack" style={{ marginTop: 14, gap: 14 }}>
        <div><p className="xs mut">Explicação simples</p><p>{s.explain}</p></div>
        <div><p className="xs mut">Na ansiedade social</p><p>{s.apply}</p></div>
        <div className="card flat"><p className="xs mut">Pergunta de reflexão</p><p className="quote" style={{ fontSize: 17 }}>{s.question}</p><button className="btn blue sm" style={{ marginTop: 10 }} onClick={() => sheet(<JournalSheet prompt={s.question} />)}>Responder no diário</button></div>
        <div className="note"><b style={{ color: "var(--ink)" }}>Ação prática:</b> {s.action}</div>
      </div>
      <p className="xs dim" style={{ marginTop: 12 }}>Resumo e interpretação com palavras próprias, sem citação literal.</p>
      <div style={{ marginTop: 16 }}><ReadButton id={id} /></div>
    </>
  );
}

/* ---------- diário e inventário ---------- */
export function JournalSheet({ prompt }: { prompt?: string }) {
  const { reward } = useApp();
  const [rate, setRate] = useState(false);
  const [es, setEs] = useState(5), [cf, setCf] = useState(5);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get("text") || "").trim();
    if (!text) return;
    setBusy(true);
    await reward(act("/journal", { prompt: prompt || "", text, selfEsteem: rate ? es : null, confidence: rate ? cf : null }), "Registro salvo.");
    setBusy(false);
  };
  return (
    <>
      <h2>{prompt ? "Reflexão" : "Diário"}</h2>
      {prompt ? <p className="quote" style={{ margin: "8px 0 14px", fontSize: 17 }}>{prompt}</p> : <p className="mut sm" style={{ marginBottom: 14 }}>Escreva o que vier. Não precisa ser bonito.</p>}
      <form className="stack" onSubmit={submit}>
        <textarea name="text" required placeholder="Escreva aqui…" aria-label="Texto do registro" />
        <label className="check"><input type="checkbox" checked={rate} onChange={e => setRate(e.target.checked)} /><span>Adicionar notas de autoestima e confiança (opcional)<br /><span className="xs mut">Registro subjetivo de hoje. O número não muda seu XP.</span></span></label>
        {rate && <div className="stack">
          <label className="f"><span>Autoestima hoje: <b>{es}</b>/10</span><input type="range" min={0} max={10} value={es} onChange={e => setEs(+e.target.value)} /></label>
          <label className="f"><span>Confiança para agir hoje: <b>{cf}</b>/10</span><input type="range" min={0} max={10} value={cf} onChange={e => setCf(+e.target.value)} /></label>
        </div>}
        <button className="btn pri full" type="submit" disabled={busy}>Salvar registro</button>
      </form>
    </>
  );
}

export function InventorySheet({ cat }: { cat?: string }) {
  const { content, reward } = useApp();
  const [c, setC] = useState(cat || content.inventoryCats[0].id);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get("text") || "").trim();
    if (text) await reward(act("/inventory", { category: c, text }), "Adicionado ao Inventário de Valor.");
  };
  return (
    <>
      <h2>Inventário de Valor</h2>
      <p className="mut sm" style={{ marginBottom: 14 }}>Registre algo verdadeiro sobre você. Pequeno também vale.</p>
      <form className="stack" onSubmit={submit}>
        <label className="f">Categoria<select value={c} onChange={e => setC(e.target.value)}>{content.inventoryCats.map(x => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>
        <label className="f">O que você quer registrar<input type="text" name="text" required maxLength={160} placeholder={content.inventoryCats.find(x => x.id === c)?.hint} /></label>
        <button className="btn pri full" type="submit">Adicionar ao inventário</button>
      </form>
    </>
  );
}

/* ---------- livros ---------- */
const KINDS = { nota: "Anotação", conceito: "Conceito favorito", reflexao: "Reflexão na vida real" } as const;
export function BookSheet({ id }: { id: string }) {
  const { state, content, ACT, reward, run, closeSheet, sheet } = useApp();
  const b = state.books.find(x => x.id === id);
  if (!b) return <p>Livro não encontrado.</p>;
  const cb = content.books.find(x => x.id === b.catalogId);
  const notes = state.readingNotes.filter(n => n.bookId === id).sort((a, c) => c.ts - a.ts);
  const logs = state.readingLogs.filter(r => r.bookId === id).sort((a, c) => c.ts - a.ts).slice(0, 4);
  const logSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const total = Number(f.get("total")) || undefined;
    const r = await reward(act(`/books/${id}/logs`, { to: Number(f.get("to")), total }), "Leitura registrada.");
    if (r) sheet(<BookSheet id={id} />);
  };
  const noteSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    const text = String(f.get("text") || "").trim(); if (!text) return;
    const r = await reward(act(`/books/${id}/notes`, { kind: f.get("kind"), text, activityId: f.get("act") || null }), "Anotação salva.");
    if (r) sheet(<BookSheet id={id} />);
  };
  return (
    <>
      <p className="xs mut">{b.author}</p><h2>{b.title}</h2>
      {cb && <p className="mut sm" style={{ marginTop: 8 }}>{cb.summary}</p>}
      <div style={{ margin: "14px 0 6px" }}><Bar pct={b.total ? (b.current / b.total) * 100 : 0} /></div>
      <p className="xs mut">{b.current} de {b.total} {b.unit}</p>
      <form className="row wrap" onSubmit={logSubmit} style={{ marginTop: 12, alignItems: "flex-end" }}>
        <label className="f" style={{ flex: 1, minWidth: 140 }}>Li até ({b.unit})<input type="number" name="to" min={0} defaultValue={b.current} required /></label>
        <label className="f" style={{ width: 110 }}>Total<input type="number" name="total" min={1} defaultValue={b.total} /></label>
        <button className="btn pri" type="submit">Registrar</button>
      </form>
      {logs.length > 0 && <p className="xs dim" style={{ marginTop: 8 }}>{logs.map(l => `${ago(l.ts)}: ${l.from} → ${l.to}`).join(" · ")}</p>}
      <h3 style={{ margin: "20px 0 8px" }}>Anotações</h3>
      <form className="stack" onSubmit={noteSubmit}>
        <div className="row wrap">
          <select name="kind" style={{ flex: 1, minWidth: 160 }} aria-label="Tipo de anotação">{Object.entries(KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <select name="act" style={{ flex: 1, minWidth: 160 }} aria-label="Atividade relacionada"><option value="">Sem atividade relacionada</option>{content.activities.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
        </div>
        <textarea name="text" required placeholder="Com suas palavras: uma ideia, um conceito ou como isso aparece na sua vida." aria-label="Anotação" />
        <button className="btn blue" type="submit">Salvar anotação</button>
      </form>
      <div className="list" style={{ marginTop: 10 }}>
        {notes.length ? notes.map(n => <div key={n.id} className="li" style={{ alignItems: "flex-start" }}><span className="ic"><Icon n={n.kind === "conceito" ? "star" : "pen"} /></span><div className="tx"><b style={{ fontWeight: 400, whiteSpace: "normal" }}>{n.text}</b><span>{KINDS[n.kind]} · {ago(n.ts)}{n.activityId && ACT[n.activityId] ? " · " + ACT[n.activityId].name : ""}</span></div></div>) : <p className="dim sm">Nenhuma anotação ainda.</p>}
      </div>
      {!b.catalogId && <button className="btn ghost sm" style={{ marginTop: 14 }} onClick={() => run(api(`/books/${id}`, { method: "DELETE" }), "Livro removido.").then(closeSheet)}><Icon n="trash" />Remover livro</button>}
    </>
  );
}

export function AddBookSheet() {
  const { run, closeSheet } = useApp();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    if (await run(api("/books", { method: "POST", body: { title: f.get("title"), author: f.get("author") || "", unit: f.get("unit"), total: Number(f.get("total")) } }), "Livro adicionado.")) closeSheet();
  };
  return (
    <>
      <h2>Adicionar livro</h2>
      <form className="stack" onSubmit={submit} style={{ marginTop: 14 }}>
        <label className="f">Título<input type="text" name="title" required maxLength={120} /></label>
        <label className="f">Autor<input type="text" name="author" maxLength={80} /></label>
        <div className="row"><label className="f" style={{ flex: 1 }}>Unidade<select name="unit"><option>páginas</option><option>capítulos</option></select></label><label className="f" style={{ flex: 1 }}>Total<input type="number" name="total" min={1} required /></label></div>
        <button className="btn pri full" type="submit">Adicionar</button>
      </form>
    </>
  );
}

/* ---------- confirmação genérica ---------- */
export function Confirm({ title, text, yes, onYes, extra }: { title: string; text: string; yes: string; onYes: () => void; extra?: ReactNode }) {
  const { closeSheet } = useApp();
  return (
    <>
      <h2>{title}</h2>
      <p className="mut" style={{ margin: "8px 0 18px" }}>{text}</p>
      <div className="row wrap"><button className="btn" onClick={closeSheet}>Cancelar</button>{extra}<button className="btn pri" onClick={onYes}>{yes}</button></div>
    </>
  );
}

/* ---------- boas-vindas ---------- */
export function Onboarding() {
  const { content, state, savePrefs, closeSheet, startTour, sheet, accountName } = useApp();
  const [prio, setPrio] = useState<SkillId[]>(state.profile.priorities);
  // Já vem com o nome da conta (Google), mas nunca por cima de um nome salvo.
  const [name, setName] = useState(initialName(state.profile.name, accountName));
  const toggle = (id: SkillId) => setPrio(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  const done = async (tour: boolean) => {
    await savePrefs({ name: name.trim(), priorities: prio, onboarded: true });
    closeSheet();
    if (tour) startTour();
  };
  return (
    <>
      <div className="brand" style={{ marginBottom: 16 }}><b><Icon n="compass" /></b>DESENVOLVA</div>
      <h2 style={{ fontSize: 26 }}>Uma jornada para viver com mais liberdade.</h2>
      <p className="mut" style={{ margin: "10px 0 14px" }}>Aqui você ganha experiência por participar, experimentar e refletir. Nunca por sentir menos ansiedade, e nada é perdido em dias sem prática.</p>
      <p className="principle" style={{ marginBottom: 18 }}>{content.principle}</p>
      <div className="stack">
        <label className="f">Como quer ser chamado? (opcional)<input type="text" value={name} onChange={e => setName(e.target.value)} maxLength={40} autoComplete="off" /></label>
        <div><p className="sm mut" style={{ marginBottom: 8 }}>O que quer desenvolver? Marque quantas quiser, até todas.</p>
          <div className="chips">{content.skills.map(s => <button key={s.id} type="button" className={`chip ${prio.includes(s.id) ? "sel" : ""}`} onClick={() => toggle(s.id)} aria-pressed={prio.includes(s.id)}><span className="dot" style={{ background: s.color }} />{s.short}</button>)}</div>
          <p className="xs dim" style={{ marginTop: 6 }}>Todas as áreas ficam abertas, marcadas ou não. Marcar só dá um empurrão nas sugestões.</p></div>
        <div className="row wrap"><button className="btn pri" onClick={() => done(true)}>Fazer o tour</button><button className="btn" onClick={() => done(false)}>Pular e começar</button></div>
        {state.profile.isAdmin && <button className="link" style={{ textAlign: "left" }} onClick={() => sheet(<ImportSheet after={() => done(false)} />)}>Já usava a versão anterior? Importar meus dados</button>}
        <p className="xs dim">Este app é uma ferramenta de prática e não substitui acompanhamento profissional. Seus registros ficam privados.</p>
      </div>
    </>
  );
}

export function ImportSheet({ after }: { after?: () => void }) {
  const { reward, toast } = useApp();
  const [text, setText] = useState("");
  const send = async (raw: string) => {
    let data: unknown;
    try { data = JSON.parse(raw); } catch { toast("Esse texto não é um JSON válido.", "x", 4000); return; }
    const r = await reward(act("/import", data), "Dados importados.");
    if (r && after) after();
  };
  return (
    <>
      <h2>Importar da versão anterior</h2>
      <p className="mut sm" style={{ margin: "6px 0 14px" }}>No app anterior, abra Perfil e toque em Copiar JSON ou Baixar JSON. Depois cole o texto abaixo ou escolha o arquivo. Dados de demonstração ficam de fora, e importar de novo não duplica nada.</p>
      <div className="stack">
        <label className="btn" style={{ cursor: "pointer" }}><Icon n="upload" />Escolher arquivo .json<input type="file" accept="application/json,.json" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) send(await f.text()); }} /></label>
        <div className="divider">ou</div>
        <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Cole o JSON aqui" style={{ minHeight: 160, fontSize: 13 }} aria-label="JSON exportado" />
        <button className="btn pri" disabled={!text.trim()} onClick={() => send(text)}>Importar</button>
      </div>
    </>
  );
}
