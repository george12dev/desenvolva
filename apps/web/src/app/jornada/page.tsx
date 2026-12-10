"use client";
import { levelInfo, regionsOpen, skillLevel, skillPoints, type SkillId } from "@desenvolva/shared";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { JourneyMap } from "@/components/map";
import { RegionSheet, SkillSheet } from "@/components/sheets";
import { Bar, Icon, PageHead, SkillIcon } from "@/components/ui";

function Journey() {
  const { state, content, sheet } = useApp();
  const L = levelInfo(state, content.levels), pts = skillPoints(state), open = regionsOpen(state, content);
  return (
    <>
      <PageHead title="Jornada" sub="Um mapa narrativo, não um percurso obrigatório. Toque numa região para ver o que explorar." />
      <div className="grid2" style={{ alignItems: "start" }}>
        <JourneyMap regions={content.regions} open={open} onSelect={id => sheet(<RegionSheet id={id} />)} />
        <div className="card"><h3 style={{ marginBottom: 6 }}>Regiões</h3>
          {content.regions.map((g, i) => (
            <button key={g.id} className="li" onClick={() => sheet(<RegionSheet id={g.id} />)}>
              <span className="ic" style={{ color: open[g.id] ? "var(--gold2)" : "var(--dim)" }}>{open[g.id] ? <b style={{ fontFamily: "var(--fh)" }}>{i + 1}</b> : <Icon n="lock" />}</span>
              <div className="tx"><b>{g.name}</b><span>{open[g.id] ? "Explorando" : g.unlock}</span></div><Icon n="arrow" />
            </button>
          ))}
        </div>
      </div>
      <h2 className="sec-t">Atributos</h2>
      <div className="card"><div className="list">
        {content.skills.map(s => { const l = skillLevel(pts[s.id]); return (
          <button key={s.id} className="li" onClick={() => sheet(<SkillSheet id={s.id as SkillId} />)}>
            <SkillIcon skill={s} size={36} /><div className="tx"><b>{s.name}</b><div style={{ marginTop: 6 }}><Bar pct={l.pct} color={s.color} /></div></div>
            <span className="mut sm" style={{ whiteSpace: "nowrap" }}>Nv {l.lv}</span>
          </button>
        ); })}
      </div><p className="xs dim" style={{ marginTop: 10 }}>Atributos são indicadores lúdicos de prática. Não medem saúde mental nem valor pessoal.</p></div>
      <h2 className="sec-t">Níveis</h2>
      <div className="card">
        {content.levels.map(Lv => { const reached = Lv.n <= L.n; return (
          <div key={Lv.n} className="lvl" style={reached ? undefined : { opacity: 0.7 }}>
            <span className="n" style={{ color: Lv.color, borderColor: reached ? Lv.color : "var(--line2)" }}>{Lv.n}</span>
            <div><b style={{ fontFamily: "var(--fh)" }}>{Lv.name}</b>{Lv.n === L.n && <> <span className="chip sel">Você está aqui</span></>}
              <p className="mut sm" style={{ margin: "4px 0 6px" }}>{Lv.desc}</p>
              {Lv.n > 1 && <div className="chips"><span className="chip">{Lv.xp} XP</span>{Lv.conds.map(k => <span key={k.k} className={`chip ${L.c[k.k] >= k.min ? "sel" : ""}`}>{L.c[k.k] >= k.min && <Icon n="check" />}{k.label}</span>)}</div>}
            </div>
          </div>
        ); })}
      </div>
      <h2 className="sec-t">Conquistas</h2>
      <div className="ach">
        {content.achievements.map(a => (
          <div key={a.id} className={state.achievements[a.id] ? "" : "off"}>
            <span style={{ color: state.achievements[a.id] ? "var(--gold2)" : "var(--dim)" }}><Icon n={state.achievements[a.id] ? "trophy" : "lock"} /></span>
            <div><b>{a.name}</b><span>{a.desc}</span></div>
          </div>
        ))}
      </div>
    </>
  );
}
export default function Page() { return <Shell><Journey /></Shell>; }
