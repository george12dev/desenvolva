"use client";
import { useTab } from "@/lib/use-tab";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { TabPanel, Tabs } from "@/components/tabs";
import { AddBookSheet, BookSheet, LessonSheet, MODULES, StoicSheet } from "@/components/sheets";
import { Bar, Icon, PageHead, SkillIcon } from "@/components/ui";
import { PracticeNav } from "@/components/practice-nav";

const TABS = ["conteudos", "estoicismo", "livros"] as const;

function Library() {
  const { state, content, SK, sheet } = useApp();
  const [tab, setTab] = useTab("conteudos", TABS);
  const authors = [...new Set(content.stoic.map(s => s.author))];
  return (
    <>
      <PageHead title="Praticar" sub="Ler: conteúdos curtos, filosofia prática e seu registro de leitura." />
      <PracticeNav current="ler" />
      <Tabs value={tab} onChange={setTab} items={[["conteudos", "Conteúdos"], ["estoicismo", "Estoicismo"], ["livros", "Livros"]]} label="Seções da biblioteca" />
      <TabPanel key={tab} tab={tab} label={{ conteudos: "Conteúdos", estoicismo: "Estoicismo", livros: "Livros" }[tab]}>
        {tab === "conteudos" && Object.entries(MODULES).filter(([m]) => content.lessons.some(l => l.module === m)).map(([m, name]) => (
          <div key={m}><h3 className="sec-t" style={{ fontSize: 16 }}>{m} · {name}</h3>
            <div className="card flat"><div className="list">{content.lessons.filter(l => l.module === m).map(l => (
              <button key={l.id} className="li" onClick={() => sheet(<LessonSheet id={l.id} />)}><SkillIcon skill={SK[l.skills[0]]} size={36} /><div className="tx"><b>{l.title}</b><span>{l.mins} min de leitura</span></div>{state.reads[l.id] ? <span className="gold"><Icon n="check" /></span> : <span className="xp">+{state.profile.xpConfig.leitura}</span>}</button>
            ))}</div></div></div>
        ))}
        {tab === "estoicismo" && <>
          <p className="mut sm" style={{ marginBottom: 6 }}>Filosofia prática com resumos originais. Estoicismo aqui não é engolir emoções: é escolher como agir junto com elas.</p>
          {authors.map(au => <div key={au}><h3 className="sec-t" style={{ fontSize: 16 }}>{au}</h3><div className="grid2">{content.stoic.filter(s => s.author === au).map(s => (
            <button key={s.id} className="card mcard" style={{ textAlign: "left", color: "var(--ink)" }} onClick={() => sheet(<StoicSheet id={s.id} />)}><div className="row between"><b style={{ fontFamily: "var(--fh)" }}>{s.concept}</b>{state.reads[s.id] && <span className="gold"><Icon n="check" /></span>}</div><p className="mut sm">{s.explain}</p></button>
          ))}</div></div>)}
        </>}
        {tab === "livros" && <>
          <div className="hd"><h2 style={{ fontSize: 18 }}>Seus livros</h2><button className="btn blue sm" onClick={() => sheet(<AddBookSheet />)}><Icon n="plus" />Adicionar livro</button></div>
          <div className="grid2">{state.books.map(b => { const p = b.total ? Math.min(100, (b.current / b.total) * 100) : 0; return (
            <button key={b.id} className="card mcard" style={{ textAlign: "left", color: "var(--ink)" }} onClick={() => sheet(<BookSheet id={b.id} />)}>
              <div><b style={{ fontFamily: "var(--fh)" }}>{b.title}</b><p className="mut sm">{b.author}</p></div><Bar pct={p} />
              <p className="xs mut">{b.current} de {b.total} {b.unit} · {p >= 100 ? "concluído" : b.current ? "lendo" : "quero ler"} · {state.readingNotes.filter(n => n.bookId === b.id).length} anotações</p>
            </button>
          ); })}</div>
          <p className="xs dim" style={{ marginTop: 12 }}>Os resumos são escritos com palavras próprias. Nenhum trecho protegido dos livros é reproduzido aqui.</p>
        </>}
      </TabPanel>
    </>
  );
}
export default function Page() { return <Shell><Library /></Shell>; }
