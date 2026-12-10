"use client";
import Link from "next/link";
import { levelInfo, recommend, skillLevel, skillPoints } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { ActivitySheet, LessonSheet, MODULES, StoicSheet } from "@/components/sheets";
import { DIFF, Diff, Feed, feed, Icon, SkillIcon, startOfDay } from "@/components/ui";

const DEST: Record<string, string> = { atencao: "/treinar/?tab=missoes", mindful: "/treinar/?tab=mindfulness", estima: "/treinar/?tab=autoestima", confianca: "/laboratorio/", coragem: "/treinar/?tab=desafios", autonomia: "/biblioteca/?tab=estoicismo" };

function Home() {
  const { state, content, SK, ACT, sheet, run } = useApp();
  const L = levelInfo(state, content.levels);
  const h = new Date().getHours();
  const greet = h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const active = state.quests.find(q => q.status === "active");
  const sug = active && ACT[active.activityId] ? ACT[active.activityId] : recommend(state, content, "diaria", 1)[0];
  const pts = skillPoints(state);
  const dayN = Math.floor(startOfDay(Date.now()) / 864e5);
  const isSt = dayN % 2 === 1 && content.stoic.length > 0;
  const st = content.stoic[dayN % Math.max(1, content.stoic.length)];
  const ls = content.lessons[dayN % Math.max(1, content.lessons.length)];
  const wk = state.xp.filter(t => t.ts > Date.now() - 7 * 864e5 && t.src !== "read");
  const wkActs = new Set(wk.map(t => t.src + t.ref + new Date(t.ts).toDateString())).size;
  const wkAreas = new Set(wk.flatMap(t => t.skills)).size;
  const R = 50, CIRC = 2 * Math.PI * R;
  return (
    <>
      <div className="page-h fade-in"><p className="mut sm">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</p><h1>{greet}{state.profile.name ? `, ${state.profile.name}` : ""}.</h1></div>
      <div className="grid2">
        <div className="card glow hero" data-tour="level">
          <div className="ring">
            <svg viewBox="0 0 120 120"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stopColor="#7aa2f7" /><stop offset=".5" stopColor="#a08ce6" /><stop offset="1" stopColor="#e7c67e" /></linearGradient></defs><circle className="tr" cx="60" cy="60" r={R} /><circle className="pg" cx="60" cy="60" r={R} strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - L.pct / 100)} /></svg>
            <div className="c"><div><b>{L.n}</b><span>nível</span></div></div>
          </div>
          <div>
            <p className="mut xs">Você é</p>
            <div className="lvname" style={{ color: L.cur.color }}>{L.cur.name}</div>
            <p className="sm" style={{ margin: "4px 0 10px" }}><b className="gold">{L.c.xp}</b> <span className="mut">XP acumulados</span></p>
            {L.next ? <p className="xs mut">Rumo a <b style={{ color: "var(--ink)" }}>{L.next.name}</b>: {L.missing.join(" · ") || "quase lá"}</p> : <p className="xs mut">Você alcançou o último nível. A jornada continua.</p>}
          </div>
        </div>
        <div className="card mcard" data-tour="mission">
          <div className="hd" style={{ margin: 0 }}><h3>{active ? "Sua missão em andamento" : "Missão sugerida"}</h3>{!active && <button className="link" onClick={() => run(api("/me/reroll", { method: "POST" }))}><Icon n="shuffle" /> Trocar</button>}</div>
          {sug ? <>
            <div className="row" style={{ alignItems: "flex-start" }}><SkillIcon skill={SK[sug.skills[0]]} /><div style={{ flex: 1 }}><b>{sug.name}</b><p className="mut sm">{sug.desc}</p></div></div>
            <div className="meta"><span className="chip"><Icon n="clock" />{sug.dur} min</span><span className="chip"><Diff d={sug.diff} /> {DIFF[sug.diff]}</span><span className="chip">+{state.profile.xpConfig[sug.type]} XP</span></div>
            <div className="row wrap"><button className="btn pri sm" onClick={() => sheet(<ActivitySheet id={sug.id} />)}>Ver missão</button><Link className="btn ghost sm" href="/treinar/">Outras opções</Link></div>
          </> : <p className="mut">Nenhuma sugestão agora.</p>}
          <p className="xs dim">Sem obrigação. Fazer, trocar ou deixar para depois são escolhas igualmente válidas.</p>
        </div>
      </div>
      <h2 className="sec-t">Seus seis caminhos</h2>
      <div className="attrs" data-tour="paths">
        {content.skills.map(s => { const l = skillLevel(pts[s.id]); return (
          <Link key={s.id} className="attr" href={DEST[s.id]}>
            <SkillIcon skill={s} /><div><div className="nm">{s.name}</div><div className="lv">Nv {l.lv}</div></div>
            <div className="bar"><i style={{ width: `${l.pct}%`, background: s.color }} /></div>
          </Link>
        ); })}
      </div>
      <div className="grid2" style={{ marginTop: 16 }}>
        {(st || ls) && <div className="card">
          <div className="hd"><h3>{isSt ? "Conceito do dia" : "Ideia do dia"}</h3><span className="chip">{isSt ? st.author : MODULES[ls.module]}</span></div>
          <p className="quote">{isSt ? st.concept : ls.title}</p>
          <p className="mut sm" style={{ margin: "8px 0 12px" }}>{isSt ? st.explain : ls.body[0]}</p>
          <button className="btn blue sm" onClick={() => sheet(isSt ? <StoicSheet id={st.id} /> : <LessonSheet id={ls.id} />)}>Ler e refletir</button>
        </div>}
        <div className="card"><div className="hd"><h3>Atividades recentes</h3><Link className="link" href="/evolucao/">Ver evolução</Link></div><Feed items={feed(state.xp, 5)} skills={SK} /></div>
      </div>
      <div className="card flat" style={{ marginTop: 16 }}><p className="sm mut">Nos últimos 7 dias: <b style={{ color: "var(--ink)" }}>{wkActs} atividades</b> em <b style={{ color: "var(--ink)" }}>{wkAreas} {wkAreas === 1 ? "área" : "áreas"}</b>. Isso é só um retrato, não uma meta.</p></div>
      <p className="principle" style={{ margin: "26px 0 8px" }}>{content.principle}</p>
    </>
  );
}

export default function Page() { return <Shell><Home /></Shell>; }
