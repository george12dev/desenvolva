"use client";
/* Administração de conteúdo: cria, edita, ordena, desativa e remove itens sem mexer em código. */
import { useEffect, useState, type ReactNode } from "react";
import { CONTACT_TOPICS, CONTENT_TYPES, USAGE_EVENTS, type ContactTopic, type ContentType, type UsageEvent } from "@desenvolva/shared";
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

const LABEL: Record<ContentType, string> = { activity: "Missões", practice: "Mindfulness", lesson: "Lições", stoic: "Estoicismo", reflection: "Reflexões", safety: "Comport. de segurança" };
const MOD: [string, string][] = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"].map(m => [m, m]);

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

/* ---------- mensagens do "Falar com o responsável" ---------- */
interface Msg { id: string; userId: string | null; topic: ContactTopic; message: string; replyTo: string | null; createdAt: number; handledAt: number | null }
const when = (ts: number) => new Date(ts).toLocaleString("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Messages() {
  const { toast } = useAdmin();
  const [rows, setRows] = useState<Msg[] | null>(null);
  const load = () => api<Msg[]>("/admin/messages").then(setRows).catch(e => toast(e.message, "x"));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const mark = async (m: Msg, handled: boolean) => { await api(`/admin/messages/${m.id}`, { method: "PATCH", body: { handled } }); load(); };
  if (rows === null) return <div className="loading" style={{ minHeight: 200 }}><div className="spinner" /></div>;
  const open = rows.filter(r => !r.handledAt);
  return (
    <>
      <div className="hd"><h3 style={{ fontSize: 18 }}>{open.length} para responder</h3></div>
      <p className="sm mut" style={{ marginBottom: 12 }}>Pedidos sobre dados (LGPD) devem ser respondidos em até 15 dias. Responda pelo seu e-mail para o endereço indicado.</p>
      {rows.length ? <div className="stack">{rows.map(m => (
        <article key={m.id} className="card" style={m.handledAt ? { opacity: 0.55 } : undefined} data-testid="admin-msg">
          <div className="row between wrap"><b>{CONTACT_TOPICS[m.topic] ?? m.topic}</b><span className="xs mut">{when(m.createdAt)}{m.handledAt ? ` · resolvida ${when(m.handledAt)}` : ""}</span></div>
          <p style={{ whiteSpace: "pre-wrap", margin: "8px 0" }}>{m.message}</p>
          <div className="row between wrap">
            <span className="sm mut">{m.replyTo ? <>Responder para <a className="link" href={`mailto:${m.replyTo}`}>{m.replyTo}</a></> : "Sem e-mail para resposta"}{m.userId ? " · tem conta" : " · sem conta"}</span>
            <button className="btn sm" onClick={() => mark(m, !m.handledAt)}>{m.handledAt ? "Reabrir" : "Marcar como resolvida"}</button>
          </div>
        </article>))}</div> : <Empty>Nenhuma mensagem ainda.</Empty>}
    </>
  );
}

/* ---------- contagem anônima de uso ---------- */
const EVENT_LABEL: Record<UsageEvent, string> = {
  "app:dia": "Aparelhos que abriram o app", "tela:hoje": "Tela Hoje", "tela:mapa": "Tela Mapa", "tela:treinar": "Tela Praticar (Treinar)",
  "tela:laboratorio": "Tela Laboratório", "tela:personagem": "Tela Personagem", "tela:evolucao": "Tela Evolução",
  "tela:perfil": "Tela Perfil", "hoje:item:mission": "Hoje: abriu a tarefa", "hoje:item:npc": "Hoje: abriu a conversa do NPC",
  "hoje:item:mind": "Hoje: abriu a pausa", "hoje:item:idea": "Hoje: abriu a ideia do dia", "hoje:item:trail": "Hoje: abriu o passo da trilha", "trilha:comecar": "Trilhas: começou ou voltou", "trilha:pausar": "Trilhas: pausou", "trilha:repetir": "Trilhas: repetiu um passo", "hoje:mais-uma": "Hoje: Mais uma tarefa",
  "hoje:como-foi": "Hoje: Como foi? (experimento)", "hoje:porta:situacao": "Hoje: porta Tenho uma situação", "hoje:porta:desafio": "Hoje: porta Quero um desafio", "hoje:porta:kit": "Hoje: porta Momento difícil", "hoje:sugestao": "Hoje: abriu a sugestão",
  "hoje:parar": "Hoje: Parar por hoje", "hoje:outra-sugestao": "Hoje: Outra sugestão", "hoje:escolher-outra": "Hoje: Escolher outra coisa",
  "escada:aberta": "Escada de desafios: abriu pelo Hoje", "escada:escolhida": "Escada: escolheu desafio para hoje", "escada:subir": "Escada: subiu de degrau",
  "hoje:kit": "Momento difícil? (Kit de bolso)", "hoje:area": "O que treinar agora: tarefa", "topo:kit": "Kit de bolso pelo topo", "recomeco:visto": "Recomeço: mostrado", "recomeco:pausa": "Recomeço: pausa de 2 min",
  "recomeco:tarefa": "Recomeço: tarefa curta", "recomeco:meta-completa": "Recomeço: quis a meta completa",
  "modo-jogo:ligado": "Modo jogo ligado", "monstro:pergunta-vista": "Pergunta dos monstrinhos mostrada", "contato:enviado": "Mensagem de contato enviada",
  "quinzena:respondida": "Pergunta da quinzena respondida", "quinzena:agora-nao": "Pergunta da quinzena adiada", "diario:pdf": "Diário baixado em PDF",
  "humor:aberto": "Como estou agora: aberto", "humor:registrado": "Como estou agora: registrado", "humor:sugestao": "Como estou agora: seguiu a sugestão",
  "qualidade:respondida": "Qualidade do dia guardada", "qualidade:hoje-nao": "Qualidade do dia: hoje não"
};
interface UsageRow { day: string; event: string; count: number }

function Usage() {
  const { toast } = useAdmin();
  const [days, setDays] = useState(28);
  const [data, setData] = useState<{ rows: UsageRow[]; from: string } | null>(null);
  useEffect(() => { setData(null); api<{ rows: UsageRow[]; from: string }>(`/admin/usage?days=${days}`).then(setData).catch(e => toast(e.message, "x")); }, [days]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!data) return <div className="loading" style={{ minHeight: 200 }}><div className="spinner" /></div>;
  const total = (e: string) => data.rows.filter(r => r.event === e).reduce((n, r) => n + r.count, 0);
  const activeDays = new Set(data.rows.map(r => r.day)).size;
  const max = Math.max(1, ...USAGE_EVENTS.map(total));
  return (
    <>
      <div className="hd"><h3 style={{ fontSize: 18 }}>Últimos {days} dias</h3>
        <div className="row" style={{ gap: 6 }}>{[7, 28, 90].map(n => <button key={n} className={`chip ${days === n ? "sel" : ""}`} aria-pressed={days === n} onClick={() => setDays(n)}>{n} dias</button>)}</div></div>
      <p className="sm mut" style={{ marginBottom: 12 }}>Contagem anônima: só dia, nome do evento e total. Não dá para saber quem fez o quê. {activeDays ? `${activeDays} ${activeDays === 1 ? "dia" : "dias"} com uso.` : "Nenhum uso registrado ainda."}</p>
      <div className="card">{USAGE_EVENTS.map(e => { const n = total(e); return (
        <div key={e} className="admin-row" data-testid="usage-row" data-event={e}>
          <div className="tx" style={{ flex: 1, minWidth: 0 }}><b style={{ fontWeight: 500 }}>{EVENT_LABEL[e]}</b>
            <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,.06)", marginTop: 6 }}><div style={{ width: `${(n / max) * 100}%`, height: "100%", borderRadius: 3, background: "var(--teal, #5ec2b7)" }} /></div></div>
          <b style={{ minWidth: 48, textAlign: "right" }}>{n}</b>
        </div>); })}</div>
      <p className="xs mut" style={{ marginTop: 10 }}>&quot;Aparelhos que abriram o app&quot; soma um por aparelho por dia (dias em UTC).</p>
    </>
  );
}

type Section = "conteudo" | "mensagens" | "uso";
function Admin() {
  const [section, setSection] = useState<Section>("conteudo");
  const [unread, setUnread] = useState(0);
  useEffect(() => { api<{ openMessages: number }>("/admin/usage?days=1").then(r => setUnread(r.openMessages)).catch(() => {}); }, [section]);
  return (
    <AdminFrame>
      <Tabs value={section} onChange={setSection} items={[["conteudo", "Conteúdo"], ["mensagens", unread ? `Mensagens (${unread})` : "Mensagens"], ["uso", "Uso"]]} label="Áreas do admin" />
      {/* sem a animação de entrada do TabPanel: a área de conteúdo já tem abas próprias que animam */}
      <div role="tabpanel" id={`panel-${section}`} aria-labelledby={`tab-${section}`}>
        {section === "conteudo" ? <ContentAdmin /> : section === "mensagens" ? <Messages /> : <Usage />}
      </div>
    </AdminFrame>
  );
}

function AdminFrame({ children }: { children: ReactNode }) {
  const { logout } = useAdmin();
  return (
    <div className="admin">
      <header className="top">
        <div className="brand"><b><Icon n="compass" /></b>DESENVOLVA<span className="admin-badge">admin</span></div>
        <span className="sp" />
        <button className="iconbtn" onClick={logout} aria-label="Sair"><Icon n="logout" /></button>
      </header>
      <main>
      {LOCAL_MODE && <div className="banner">Modo local: usuário de desenvolvimento.</div>}
      {children}
      </main>
    </div>
  );
}

function ContentAdmin() {
  const { sheet, closeSheet, toast } = useAdmin();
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
    <>
      <div className="page-h"><h1>Conteúdo</h1><p>Edite missões, práticas, lições, estoicismo e reflexões. As mudanças aparecem para todos em poucos segundos.</p></div>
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
    </>
  );
}
export default Admin;
