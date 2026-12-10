"use client";
/* Administração de conteúdo: cria, edita, ordena, desativa e remove itens sem mexer em código. */
import { useEffect, useState, type ReactNode } from "react";
import { CONTENT_TYPES, type ContentType } from "@desenvolva/shared";
import { Icon, TabPanel, Tabs } from "@desenvolva/kit";
import { api } from "@/lib/api";
import { useAdmin } from "@/components/admin-context";
import { LOCAL_MODE } from "@/lib/auth";

const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;

function Confirm({ title, text, yes, onYes }: { title: string; text: string; yes: string; onYes: () => void }) {
  const { closeSheet } = useAdmin();
  return (
    <>
      <h2>{title}</h2>
      <p className="mut" style={{ margin: "8px 0 18px" }}>{text}</p>
      <div className="row wrap"><button className="btn" onClick={closeSheet}>Cancelar</button><button className="btn pri" onClick={onYes}>{yes}</button></div>
    </>
  );
}

interface Row { type: ContentType; id: string; data: Record<string, unknown>; sort: number; active: boolean }
type F = { k: string; label: string; kind: "text" | "textarea" | "number" | "select" | "skills" | "list" | "bool"; opts?: [string, string][] };

const LABEL: Record<ContentType, string> = { activity: "Missões", practice: "Mindfulness", lesson: "Lições", stoic: "Estoicismo", book: "Livros", reflection: "Reflexões", safety: "Comport. de segurança" };
const MOD: [string, string][] = ["A", "B", "C", "D", "E", "F"].map(m => [m, m]);

function fields(type: ContentType, ctx: Record<string, string>, xp: Record<string, { label: string }>): F[] {
  const id: F = { k: "id", label: "Identificador (único, sem espaços)", kind: "text" };
  const skills: F = { k: "skills", label: "Atributos", kind: "skills" };
  switch (type) {
    case "activity": return [id, { k: "name", label: "Nome", kind: "text" }, { k: "module", label: "Módulo", kind: "select", opts: MOD }, skills,
      { k: "type", label: "Tipo de XP", kind: "select", opts: Object.entries(xp).map(([k, v]) => [k, v.label]) },
      { k: "period", label: "Período", kind: "select", opts: [["diaria", "Diária"], ["semanal", "Semanal"]] },
      { k: "diff", label: "Dificuldade", kind: "select", opts: [["1", "Leve"], ["2", "Moderada"], ["3", "Intensa"]] },
      { k: "dur", label: "Duração (min)", kind: "number" }, { k: "ctx", label: "Contexto", kind: "select", opts: Object.entries(ctx) },
      { k: "desc", label: "Descrição", kind: "textarea" }, { k: "goal", label: "Objetivo", kind: "textarea" }, { k: "steps", label: "Passos", kind: "list" },
      { k: "safety", label: "Envolve comportamento de segurança", kind: "bool" }, { k: "challenge", label: "Aparece em Desafios", kind: "bool" },
      { k: "lab", label: "Leva ao Laboratório", kind: "bool" }, { k: "inventory", label: "Leva ao Inventário", kind: "bool" }];
    case "practice": return [id, { k: "name", label: "Nome", kind: "text" }, skills, { k: "goal", label: "Objetivo", kind: "textarea" }, { k: "cues", label: "Instruções (em ordem, distribuídas pelo tempo)", kind: "list" }];
    case "lesson": return [id, { k: "title", label: "Título", kind: "text" }, { k: "module", label: "Módulo", kind: "select", opts: MOD }, skills, { k: "mins", label: "Minutos de leitura", kind: "number" }, { k: "body", label: "Parágrafos", kind: "list" }, { k: "tryIt", label: "Experimente", kind: "textarea" }];
    case "stoic": return [id, { k: "author", label: "Autor", kind: "text" }, { k: "concept", label: "Conceito", kind: "text" }, skills, { k: "explain", label: "Explicação simples", kind: "textarea" }, { k: "apply", label: "Aplicação na ansiedade social", kind: "textarea" }, { k: "question", label: "Pergunta de reflexão", kind: "textarea" }, { k: "action", label: "Ação prática", kind: "textarea" }];
    case "book": return [id, { k: "title", label: "Título", kind: "text" }, { k: "author", label: "Autor", kind: "text" }, { k: "unit", label: "Unidade (páginas, capítulos…)", kind: "text" }, { k: "total", label: "Total", kind: "number" }, skills, { k: "summary", label: "Resumo original (sem citar o livro)", kind: "textarea" }];
    default: return [id, { k: "text", label: "Texto", kind: "textarea" }];
  }
}
const titleOf = (r: Row) => String(r.data.name ?? r.data.title ?? r.data.concept ?? r.data.text ?? r.id);

function Editor({ type, row, onSaved }: { type: ContentType; row: Row | null; onSaved: () => void }) {
  const { content, toast, closeSheet } = useAdmin();
  const fs = fields(type, content.contexts, content.xpTypes);
  const [d, setD] = useState<Record<string, unknown>>(() => row ? { ...row.data } : Object.fromEntries(fs.map(f => [f.k, f.kind === "list" || f.kind === "skills" ? [] : f.kind === "number" ? 1 : f.kind === "bool" ? false : f.kind === "select" ? f.opts?.[0]?.[0] ?? "" : ""])));
  const [active, setActive] = useState(row?.active ?? true);
  const [sort, setSort] = useState(row?.sort ?? 999);
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: unknown) => setD(p => ({ ...p, [k]: v }));
  const save = async () => {
    setBusy(true);
    const data = { ...d }; if ("diff" in data) data.diff = Number(data.diff);
    for (const f of fs) if (f.kind === "list") data[f.k] = (data[f.k] as string[]).map(s => s.trim()).filter(Boolean);
    for (const f of fs) if (f.kind === "bool" && !data[f.k]) delete data[f.k];
    try { await api(`/admin/content/${type}/${encodeURIComponent(row?.id ?? String(data.id))}`, { method: "PUT", body: { data, active, sort } }); toast("Conteúdo salvo."); closeSheet(); onSaved(); }
    catch (e) { toast(e instanceof Error ? e.message : "Erro ao salvar.", "x", 6000); }
    setBusy(false);
  };
  return (
    <>
      <p className="xs mut">{LABEL[type]}</p><h2>{row ? "Editar" : "Novo item"}</h2>
      <div className="stack" style={{ marginTop: 14 }}>
        {fs.map(f => {
          const v = d[f.k];
          if (f.kind === "bool") return <label key={f.k} className="check"><input type="checkbox" checked={!!v} onChange={e => set(f.k, e.target.checked)} /><span>{f.label}</span></label>;
          if (f.kind === "skills") return <div key={f.k}><p className="sm mut" style={{ marginBottom: 8 }}>{f.label}</p><div className="chips">{content.skills.map(s => { const on = (v as string[]).includes(s.id); return <button key={s.id} type="button" className={`chip ${on ? "sel" : ""}`} onClick={() => set(f.k, on ? (v as string[]).filter(x => x !== s.id) : [...(v as string[]), s.id])}><span className="dot" style={{ background: s.color }} />{s.short}</button>; })}</div></div>;
          if (f.kind === "list") { const arr = v as string[]; return (
            <div key={f.k}><p className="sm mut" style={{ marginBottom: 8 }}>{f.label}</p><div className="field-list">
              {arr.map((s, i) => <div key={i} className="row"><textarea style={{ minHeight: 56 }} value={s} onChange={e => set(f.k, arr.map((x, j) => (j === i ? e.target.value : x)))} aria-label={`${f.label} ${i + 1}`} /><button type="button" className="iconbtn" aria-label="Remover" onClick={() => set(f.k, arr.filter((_, j) => j !== i))}><Icon n="x" /></button></div>)}
              <button type="button" className="btn sm" onClick={() => set(f.k, [...arr, ""])}><Icon n="plus" />Adicionar</button>
            </div></div>
          ); }
          return <label key={f.k} className="f">{f.label}
            {f.kind === "textarea" ? <textarea value={String(v ?? "")} onChange={e => set(f.k, e.target.value)} />
              : f.kind === "select" ? <select value={String(v ?? "")} onChange={e => set(f.k, e.target.value)}>{f.opts!.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              : <input type={f.kind === "number" ? "number" : "text"} value={String(v ?? "")} onChange={e => set(f.k, f.kind === "number" ? Number(e.target.value) : e.target.value)} />}
          </label>;
        })}
        <div className="row wrap"><label className="check" style={{ flex: 1 }}><input type="checkbox" checked={active} onChange={e => setActive(e.target.checked)} /><span>Ativo (aparece no app)</span></label>
          <label className="f" style={{ width: 120 }}>Ordem<input type="number" value={sort} onChange={e => setSort(Number(e.target.value))} /></label></div>
        <button className="btn pri full" onClick={save} disabled={busy}>Salvar</button>
      </div>
    </>
  );
}

function Admin() {
  const { sheet, closeSheet, toast, logout } = useAdmin();
  const [type, setType] = useState<ContentType>("activity");
  const [rows, setRows] = useState<Row[] | null>(null);
  const load = () => api<Row[]>("/admin/content").then(setRows).catch(e => toast(e.message, "x"));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const list = (rows ?? []).filter(r => r.type === type).sort((a, b) => a.sort - b.sort);
  const saved = () => { load(); };
  const move = async (i: number, dir: -1 | 1) => {
    const ids = list.map(r => r.id); const j = i + dir; if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await api("/admin/content/reorder", { method: "POST", body: { type, ids } }); saved();
  };
  return (
    <div className="admin">
      <header className="top">
        <div className="brand"><b><Icon n="compass" /></b>DESENVOLVA<span className="admin-badge">admin</span></div>
        <span className="sp" />
        <button className="iconbtn" onClick={logout} aria-label="Sair"><Icon n="logout" /></button>
      </header>
      <main>
      {LOCAL_MODE && <div className="banner">Modo local: usuário de desenvolvimento.</div>}
      <div className="page-h"><h1>Conteúdo</h1><p>Edite missões, práticas, lições, estoicismo, livros e reflexões. As mudanças aparecem para todos em poucos segundos.</p></div>
      <Tabs value={type} onChange={setType} items={CONTENT_TYPES.map(t => [t, LABEL[t]])} label="Tipos de conteúdo" />
      <TabPanel key={type} tab={type} label={LABEL[type]}>
      <div className="hd"><h3 style={{ fontSize: 18 }}>{list.length} itens</h3><button className="btn pri sm" onClick={() => sheet(<Editor type={type} row={null} onSaved={saved} />)}><Icon n="plus" />Novo</button></div>
      {rows === null ? <div className="loading" style={{ minHeight: 200 }}><div className="spinner" /></div> : list.length ? (
        <div className="card">{list.map((r, i) => (
          <div key={r.id} className="admin-row" style={r.active ? undefined : { opacity: 0.5 }}>
            <button className="li" style={{ border: 0, padding: 0 }} onClick={() => sheet(<Editor type={type} row={r} onSaved={saved} />)}><div className="tx"><b>{titleOf(r)}</b><span>{r.id}{r.active ? "" : " · inativo"}</span></div></button>
            <div className="row" style={{ gap: 4 }}>
              <button className="iconbtn" style={{ width: 44, height: 44 }} aria-label={`Subir ${titleOf(r)}`} onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
              <button className="iconbtn" style={{ width: 44, height: 44 }} aria-label={`Descer ${titleOf(r)}`} onClick={() => move(i, 1)} disabled={i === list.length - 1}>↓</button>
              <button className="iconbtn" style={{ width: 44, height: 44 }} aria-label={`Remover ${titleOf(r)}`} onClick={() => sheet(<Confirm title="Remover este item?" text="Ele some do app para todos. Registros antigos dos usuários continuam guardados. Para só esconder, desmarque Ativo." yes="Remover" onYes={async () => { await api(`/admin/content/${type}/${encodeURIComponent(r.id)}`, { method: "DELETE" }); closeSheet(); saved(); }} />)}><Icon n="trash" /></button>
            </div>
          </div>
        ))}</div>
      ) : <Empty>Nenhum item deste tipo no banco. Rode o seed (pnpm db:seed) ou crie um novo.</Empty>}
      </TabPanel>
      </main>
    </div>
  );
}
export default Admin;
