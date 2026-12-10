"use client";
/* Início: um único próximo passo. O resto fica recolhido em "Ver mais" para não competir pela atenção. */
import Link from "next/link";
import { levelInfo, recommend, skillLevel, skillPoints } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { NewExperiment } from "@/components/lab";
import { CharStrip } from "@/components/character";
import { ActivitySheet, LessonSheet, MODULES, StoicSheet } from "@/components/sheets";
import { Bar, DIFF, Diff, Feed, feed, Icon, SkillIcon, startOfDay } from "@/components/ui";

const DEST: Record<string, string> = { atencao: "/treinar/?tab=missoes", mindful: "/treinar/?tab=mindfulness", estima: "/treinar/?tab=autoestima", confianca: "/treinar/?tab=laboratorio", coragem: "/treinar/?tab=missoes", autonomia: "/biblioteca/?tab=estoicismo" };

function NextStep() {
  const { state, content, SK, ACT, sheet, run } = useApp();
  const active = state.quests.find(q => q.status === "active" && ACT[q.activityId]);
  const planned = state.experiments.filter(e => e.status === "planejado").sort((a, b) => b.ts - a.ts)[0];

  if (!active && planned) {
    return (
      <div className="card glow next" data-tour="mission">
        <p className="xs mut">Seu próximo passo</p>
        <h2>Registrar o resultado do experimento</h2>
        <p className="mut">{planned.situation}</p>
        <button className="btn pri big" onClick={() => sheet(<NewExperiment existing={planned} />)}>Registrar agora</button>
        <Link className="link sm" href="/treinar/">Prefiro fazer outra coisa</Link>
      </div>
    );
  }
  const sug = active ? ACT[active.activityId] : recommend(state, content, "diaria", 1)[0];
  if (!sug) return <div className="card next" data-tour="mission"><p className="mut">Nenhuma sugestão agora. Explore em <Link href="/treinar/">Praticar</Link>.</p></div>;
  return (
    <div className="card glow next" data-tour="mission">
      <p className="xs mut">{active ? "Você começou esta missão" : "Seu próximo passo"}</p>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <SkillIcon skill={SK[sug.skills[0]]} />
        <div style={{ flex: 1 }}><h2>{sug.name}</h2><p className="mut">{sug.desc}</p></div>
      </div>
      <div className="meta"><span className="chip"><Icon n="clock" />{sug.dur} min</span><span className="chip"><Diff d={sug.diff} /> {DIFF[sug.diff]}</span><span className="chip">+{state.profile.xpConfig[sug.type]} XP</span></div>
      <button className="btn pri big" onClick={() => sheet(<ActivitySheet id={sug.id} />)}>{active ? "Continuar" : "Começar"}</button>
      <div className="row between wrap">
        {!active ? <button className="link sm" onClick={() => run(api("/me/reroll", { method: "POST" }))}><Icon n="shuffle" /> Sugerir outra</button> : <span />}
        <Link className="link sm" href="/treinar/">Escolher outra coisa</Link>
      </div>
      <p className="xs dim">Sem obrigação. Fazer, trocar ou deixar para depois são escolhas igualmente válidas.</p>
    </div>
  );
}

function Home() {
  const { state, content, SK, sheet } = useApp();
  const L = levelInfo(state, content.levels);
  const h = new Date().getHours();
  const greet = h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const pts = skillPoints(state);
  const dayN = Math.floor(startOfDay(Date.now()) / 864e5);
  const isSt = dayN % 2 === 1 && content.stoic.length > 0;
  const st = content.stoic[dayN % Math.max(1, content.stoic.length)];
  const ls = content.lessons[dayN % Math.max(1, content.lessons.length)];
  const wk = state.xp.filter(t => t.ts > Date.now() - 7 * 864e5 && t.src !== "read");
  const wkActs = new Set(wk.map(t => t.src + t.ref + new Date(t.ts).toDateString())).size;
  return (
    <div className="home">
      <div className="page-h fade-in"><h1>{greet}{state.profile.name ? `, ${state.profile.name}` : ""}.</h1><p>Uma coisa de cada vez.</p></div>
      <NextStep />
      {!state.profile.rpgHidden ? <CharStrip /> : <Link className="card flat lvstrip" href="/evolucao/?tab=personagem" data-tour="level">
        <span className="lvn" style={{ borderColor: L.cur.color, color: L.cur.color }}>{L.n}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="row between"><b>{L.cur.name}</b><span className="sm"><b className="gold">{L.c.xp}</b> <span className="mut">XP</span></span></div>
          <Bar pct={L.pct} color={L.cur.color} />
        </div>
        <Icon n="arrow" />
      </Link>}
      <details className="more">
        <summary>Ver mais</summary>
        <h2 className="sec-t" style={{ marginTop: 14 }}>Seus seis caminhos</h2>
        <div className="attrs">
          {content.skills.map(s => { const l = skillLevel(pts[s.id]); return (
            <Link key={s.id} className="attr" href={DEST[s.id]}>
              <SkillIcon skill={s} /><div><div className="nm">{s.name}</div><div className="lv">Nv {l.lv}</div></div>
              <div className="bar"><i style={{ width: `${l.pct}%`, background: s.color }} /></div>
            </Link>
          ); })}
        </div>
        {(st || ls) && <div className="card" style={{ marginTop: 16 }}>
          <div className="hd"><h3>{isSt ? "Conceito do dia" : "Ideia do dia"}</h3><span className="chip">{isSt ? st.author : MODULES[ls.module]}</span></div>
          <p className="quote">{isSt ? st.concept : ls.title}</p>
          <p className="mut sm" style={{ margin: "8px 0 12px" }}>{isSt ? st.explain : ls.body[0]}</p>
          <button className="btn blue sm" onClick={() => sheet(isSt ? <StoicSheet id={st.id} /> : <LessonSheet id={ls.id} />)}>Ler e refletir</button>
        </div>}
        <div className="card" style={{ marginTop: 16 }}><div className="hd"><h3>Atividades recentes</h3><Link className="link" href="/evolucao/">Ver evolução</Link></div><Feed items={feed(state.xp, 5)} skills={SK} />
          <p className="xs dim" style={{ marginTop: 10 }}>Nos últimos 7 dias: {wkActs} atividades. Isso é só um retrato, não uma meta.</p></div>
      </details>
      <p className="principle" style={{ margin: "26px 0 8px" }}>{content.principle}</p>
    </div>
  );
}

export default function Page() { return <Shell><Home /></Shell>; }
