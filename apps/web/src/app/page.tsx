"use client";
/* Início: um único próximo passo. O resto fica recolhido em "Ver mais" para não competir pela atenção. */
import Link from "next/link";
import { levelInfo, pickNextStep, skillLevel, skillPoints } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { NewExperiment } from "@/components/lab";
import { MindPlayer } from "@/components/mind";
import { StepSheet } from "@/components/world";
import { CharStrip } from "@/components/character";
import { ActivitySheet, LessonSheet, MODULES, StoicSheet } from "@/components/sheets";
import { Bar, DIFF, Diff, Feed, feed, Icon, SkillIcon, startOfDay } from "@/components/ui";

const DEST: Record<string, string> = { atencao: "/treinar/?tab=missoes", mindful: "/treinar/?tab=mindfulness", estima: "/treinar/?tab=autoestima", confianca: "/treinar/?tab=laboratorio", coragem: "/treinar/?tab=missoes", autonomia: "/biblioteca/?tab=estoicismo" };

function NextStep() {
  const { state, content, SK, ACT, sheet, run } = useApp();
  const { step, total } = pickNextStep(state, content);
  if (!step) return <div className="card next" data-tour="mission"><p className="mut">Nenhuma sugestão agora. Explore em <Link href="/treinar/">Praticar</Link>.</p></div>;
  const a = step.kind === "quest" || step.kind === "activity" ? ACT[step.id] : null;
  const planned = step.kind === "experiment" ? state.experiments.find(e => e.id === step.id) : null;
  const boss = step.kind === "boss" ? state.rpg.bosses.find(b => b.id === step.id) : null;
  const open = () => {
    if (planned) sheet(<NewExperiment existing={planned} />);
    else if (boss && step.step != null) sheet(<StepSheet boss={boss} index={step.step} />);
    else if (step.kind === "mind") sheet(<MindPlayer id={step.id} mins={5} />);
    else sheet(<ActivitySheet id={step.id} />);
  };
  const label = step.kind === "experiment" ? "Registrar agora" : step.kind === "quest" ? "Continuar" : step.kind === "boss" ? "Ver o degrau" : "Começar";
  const skill = a ? SK[a.skills[0]] : step.kind === "mind" ? SK.mindful : null;
  return (
    <div className="card glow next" data-tour="mission" data-kind={step.kind} data-id={`${step.id}:${step.step ?? ""}`}>
      <p className="xs mut">Seu próximo passo</p>
      <div className="row" style={{ alignItems: "flex-start" }}>
        {skill && <SkillIcon skill={skill} />}
        <div style={{ flex: 1 }}>
          <h2>{step.title}</h2>
          {planned ? <p className="mut">{planned.situation}</p> : a ? <p className="mut">{a.desc}</p> : null}
        </div>
      </div>
      <p className="sm why" data-testid="next-why"><Icon n="spark" /> {step.reason}</p>
      {a && <div className="meta"><span className="chip"><Icon n="clock" />{a.dur} min</span><span className="chip"><Diff d={a.diff} /> {DIFF[a.diff]}</span></div>}
      <button className="btn pri big" onClick={open}>{label}</button>
      <div className="row between wrap">
        {total > 1 ? <button className="link sm" onClick={() => run(api("/me/reroll", { method: "POST" }))}><Icon n="shuffle" /> Outra sugestão</button> : <span />}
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
