"use client";
/* Árvore de habilidades: técnicas reais, desbloqueadas com pontos de classe e aprofundadas pelo uso. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AREAS, SKILL_USES, skillTree, type SkillView } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "./app-context";
import { useChar } from "./character";
import { MindPlayer } from "./mind";
import { ActivitySheet, InventorySheet, JournalSheet, StoicSheet } from "./sheets";
import { Icon } from "./ui";
import { WhenToUse } from "./skill-hint";

function useTree() {
  const { state } = useApp();
  const c = useChar();
  return { c, views: skillTree(state, state.rpg.skills, c.pointsFree) };
}

function Pips({ lv, max }: { lv: number; max: number }) {
  return <span className="pips" role="img" aria-label={`Nível ${lv} de 5`}>{[1, 2, 3, 4, 5].map(i => <i key={i} className={i <= lv ? "on" : i <= max ? "cap" : ""} />)}</span>;
}
const tierMax = (t: number) => [0, 2, 4, 5][t];

export function SkillTree() {
  const { sheet } = useApp();
  const { c, views } = useTree();
  const order = c.cls.path;
  return (
    <>
      <div className="row between wrap" style={{ margin: "26px 0 10px", gap: 8 }}>
        <h2 className="sec-t" style={{ margin: 0 }}>Árvore de habilidades</h2>
        <span className={`chip ${c.pointsFree ? "sel" : ""}`}><Icon n="star" />{c.pointsFree} {c.pointsFree === 1 ? "ponto livre" : "pontos livres"}</span>
      </div>
      <p className="mut sm" style={{ marginBottom: 12 }}>Cada habilidade é uma técnica de verdade. Um ponto desbloqueia; o nível sobe quando você pratica. Toda classe pode aprender tudo; a ordem abaixo é só a sugestão de {c.cls.name}.</p>
      <div className="tree">
        {order.map((a, i) => {
          const area = AREAS.find(x => x.id === a)!;
          const list = views.filter(v => v.skill.area === a);
          return (
            <section key={a} className="card area" style={{ ["--ac" as string]: area.color }}>
              <div className="row between"><h3>{area.name}</h3>{i === 0 && <span className="chip sel">Sugerido</span>}</div>
              <div className="list">{list.map(v => (
                <button key={v.skill.id} className={`li skill ${v.tier ? "" : "locked"}`} onClick={() => sheet(<SkillDetail id={v.skill.id} />)}>
                  <span className="ic" style={{ color: v.tier ? area.color : "var(--dim)" }}><Icon n={v.tier ? "spark" : "lock"} /></span>
                  <div className="tx"><b>{v.skill.name}</b><span>{v.tier ? `${v.uses} ${v.uses === 1 ? "uso" : "usos"}` : v.canBuy ? "Pronta para desbloquear" : "Bloqueada"}</span></div>
                  {v.tier ? <Pips lv={v.lv} max={tierMax(v.tier)} /> : v.canBuy ? <span className="chip sel">1 ponto</span> : null}
                </button>
              ))}</div>
            </section>
          );
        })}
      </div>
    </>
  );
}

export function practiceAction(v: Pick<SkillView, "skill">, open: (node: React.ReactNode) => void, go: (href: string) => void) {
  const p = v.skill.practice;
  switch (p.kind) {
    case "activity": return () => open(<ActivitySheet id={p.id!} />);
    case "mind": return () => open(<MindPlayer id={p.id!} mins={5} />);
    case "stoic": return () => open(<StoicSheet id={p.id!} />);
    case "inventory": return () => open(<InventorySheet />);
    case "journal": return () => open(<JournalSheet />);
    case "lab": return () => go("/laboratorio/");
    default: return null;
  }
}

export function SkillDetail({ id }: { id: string }) {
  const { run, sheet, closeSheet } = useApp();
  const router = useRouter();
  const { c, views } = useTree();
  const v = views.find(x => x.skill.id === id)!;
  const [busy, setBusy] = useState(false);
  const area = AREAS.find(a => a.id === v.skill.area)!;
  const buy = async () => { setBusy(true); await run(api(`/rpg/skills/${id}`, { method: "POST" }), v.tier ? `${v.skill.name} aprofundada.` : `${v.skill.name} desbloqueada.`); setBusy(false); };
  const practice = practiceAction(v, sheet, href => { closeSheet(); router.push(href); });
  const needUses = v.tier < 3 ? [0, 0, SKILL_USES[2], SKILL_USES[4]][v.tier + 1] : 0;
  return (
    <>
      <p className="xs mut">{area.name}</p>
      <h2>{v.skill.name}</h2>
      <p className="mut" style={{ margin: "6px 0 12px" }}>{v.skill.desc}</p>
      <WhenToUse skill={v.skill} locked={!v.tier} />
      <div className="row wrap" style={{ gap: 8, marginBottom: 14 }}>
        {v.tier ? <><span className="chip sel">Nível {v.lv}</span><Pips lv={v.lv} max={tierMax(v.tier)} /></> : <span className="chip"><Icon n="lock" />Bloqueada</span>}
        <span className="chip">{v.uses} {v.uses === 1 ? "uso registrado" : "usos registrados"}</span>
      </div>
      <h3 style={{ fontSize: 15, marginBottom: 8 }}>Variações</h3>
      <ol className="variants">{v.skill.levels.map((t, i) => {
        const n = i + 1, open = v.tier > 0 && n <= v.lv;
        return <li key={n} className={open ? "" : "off"}><b>Nv {n}</b> <span>{open || n === v.lv + 1 ? t : "…"}</span>{!open && n === v.lv + 1 && v.tier > 0 && n <= tierMax(v.tier) && <em className="xs mut"> · {SKILL_USES[n - 1] - v.uses} usos para liberar</em>}</li>;
      })}</ol>
      <div className="stack" style={{ marginTop: 16 }}>
        {practice && <button className="btn blue full" onClick={practice}><Icon n="play" />Praticar esta técnica</button>}
        {v.buyLabel && (v.canBuy
          ? <button className="btn pri full" disabled={busy} onClick={buy}><Icon n="star" />{v.buyLabel} · 1 ponto</button>
          : <p className="xs mut">{v.tier && v.uses < needUses ? `${v.buyLabel}: pratique mais ${needUses - v.uses} ${needUses - v.uses === 1 ? "vez" : "vezes"}.` : !c.pointsFree ? "Sem pontos livres agora. Cada nível de classe dá mais um." : ""}</p>)}
      </div>
      <p className="xs dim" style={{ marginTop: 12 }}>Habilidades não mudam o XP de nenhuma prática. Elas mostram o que você treina e abrem variações mais profundas.</p>
    </>
  );
}
