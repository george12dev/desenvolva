"use client";
/* Trilhas guiadas (docs/specs/trilhas.md): o cartão do Mapa e o botão de cada passo.
   As regras estão em packages/shared/src/trails.ts; o conteúdo em packages/shared/src/trilhas/. */
import { activeTrail, FOCUS_TRAILS, isHabitTest, MENTOR_BY_ID, TRAIL_KEY, TRAILS, trailStatus, trailSteps, type Trail, type TrailCond, type UserState } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { track } from "@/lib/usage";
import { unlockSound } from "@/lib/voice";
import { useApp } from "./app-context";
import { useFocus } from "./focus";
import { ThoughtSheet } from "./bestiary";
import { HabitTest, NewExperiment } from "./lab";
import { MindPlayer } from "./mind";
import { MentorSprite } from "./pixel";
import { ActivitySheet, LessonSheet } from "./sheets";
import { BossSheet, NewBossSheet } from "./world";
import { Bar, Icon } from "./ui";

const progressOf = (s: UserState, t: Trail) => s.trails?.[TRAIL_KEY + t.id];

/** Rótulo do botão de um passo. */
const LABEL: Record<TrailCond["k"], string> = { read: "Ler", thought: "Registrar", mind: "Praticar", act: "Ver a tarefa", expPlanned: "Planejar", expDone: "Registrar o resultado", journal: "Escrever", inv: "Anotar", boss: "Ver o chefe" };

/** Abre o que o passo pede: a lição, a tarefa, a pausa, o registro, o experimento ou o chefe da trilha. */
export function useOpenTrailStep() {
  const { state, sheet } = useApp();
  return (t: Trail, index: number) => {
    const step = trailSteps(t)[index];
    if (!step) return;
    const c = step.cond;
    const st = trailStatus(state, t, progressOf(state, t));
    const since = (index > 0 ? st.doneAt[index - 1] : null) ?? progressOf(state, t)?.startedTs ?? 0;
    switch (c.k) {
      case "read": sheet(<LessonSheet id={c.id} />); return;
      case "thought": sheet(<ThoughtSheet monsterId={c.ids?.[0]} />); return;
      case "mind": unlockSound(); sheet(<MindPlayer id={c.ids?.[0] ?? "m1"} mins={5} />); return;
      case "act": sheet(c.ids?.length ? <ActivitySheet id={c.ids[0]} /> : <NewExperiment />); return;
      case "expPlanned": sheet(<HabitTest />); return;
      case "expDone": {
        // um teste planejado abre o resultado; senão, o teste curto de hábito (docs/specs/habitos-do-dia-a-dia.md)
        const planned = [...state.experiments].reverse().find(e => e.status === "planejado");
        sheet(!planned ? <HabitTest /> : isHabitTest(planned) ? <HabitTest existing={planned} /> : <NewExperiment existing={planned} />); return;
      }
      case "boss": {
        // o chefe escolhido depois do passo anterior, se já existe; senão, o modelo da trilha (dá para mudar os textos)
        const b = [...state.rpg.bosses].reverse().find(x => !x.defeatedTs && x.ts >= since);
        sheet(b ? <BossSheet id={b.id} /> : <NewBossSheet template={{ region: t.region, ...t.boss }} />); return;
      }
      case "journal": case "inv": location.assign("/treinar/?tab=autoestima"); return;
    }
  };
}

function StepButton({ t, index, pri }: { t: Trail; index: number; pri?: boolean }) {
  const open = useOpenTrailStep();
  const k = trailSteps(t)[index]?.cond.k ?? "act";
  return <button className={`btn ${pri ? "pri" : ""}`} onClick={() => open(t, index)}>{LABEL[k]}</button>;
}

/** Lista de passos. Os feitos (índice < done) ganham "Repetir" (docs/specs/repetir-passo-da-trilha.md):
    abre o mesmo que o passo abriu da primeira vez; a trilha não volta, porque só se cria um registro novo. */
function StepList({ t, done }: { t: Trail; done: number }) {
  const open = useOpenTrailStep();
  const repeat = (i: number) => { track("trilha:repetir"); open(t, i); };
  return (
    <>
      <ul className="list" style={{ marginTop: 8, padding: 0, listStyle: "none" }}>{trailSteps(t).map((x, i) => (
        <li key={i} className="li" data-step-item={i} style={{ opacity: i > done ? 0.6 : 1 }}>
          <span className="ic"><Icon n={i < done ? "check" : i === done ? "target" : "step"} /></span>
          <div className="tx" style={{ flex: 1 }}><b>{x.title}</b><span style={{ whiteSpace: "normal" }}>{x.text}</span></div>
          {i < done && <button className="btn sm" onClick={() => repeat(i)}>Repetir</button>}
        </li>
      ))}</ul>
      {done > 0 && <p className="xs dim" style={{ marginTop: 6 }}>Repetir não muda o seu progresso na trilha.</p>}
    </>
  );
}

/** A trilha ativa: etapa, próximo passo com um botão e a lista de passos. */
function ActiveTrail({ t }: { t: Trail }) {
  const { state, run } = useApp();
  const st = trailStatus(state, t, progressOf(state, t));
  const steps = trailSteps(t);
  const cur = steps[st.step];
  const mentor = MENTOR_BY_ID[t.mentor];
  const pause = () => { track("trilha:pausar"); run(api(`/trails/${t.id}/pause`, { method: "POST" }), "Trilha pausada. Nada se perde, e dá para voltar quando quiser."); };
  return (
    <div className="card glow trail" data-trail={t.id} data-step={st.step}>
      <div className="row between"><p className="xs mut">Sua trilha</p><span className="chip">{st.step} de {st.total}</span></div>
      <div className="row" style={{ alignItems: "center" }}>
        {!state.profile.rpgHidden && mentor && <MentorSprite m={mentor} size={44} />}
        <div><h2>{t.name}</h2><p className="sm mut">{t.goal}</p></div>
      </div>
      {st.step === 0 && !state.profile.rpgHidden && mentor && <p className="sm" style={{ margin: 0 }}>{mentor.name}: “{t.intro.join(" ")}”</p>}
      <Bar pct={(st.step / st.total) * 100} color="var(--teal)" />
      <ol className="trail-stages">{t.stages.map((g, i) => (
        <li key={g.name} className={i < st.stage ? "done" : i === st.stage ? "now" : ""}>{g.name}</li>
      ))}</ol>
      {cur && <div className="trail-next">
        <p className="xs mut">Passo {st.step + 1} · {t.stages[cur.stage].name}</p>
        <b>{cur.title}</b>
        <p className="sm">{cur.text}{st.need > 1 ? ` (${st.have} de ${st.need})` : ""}</p>
        <StepButton t={t} index={st.step} pri />
      </div>}
      <details className="daymore">
        <summary className="link sm">Ver todos os passos</summary>
        <StepList t={t} done={st.step} />
      </details>
      <p className="xs dim">Sem prazo. Cada passo se marca sozinho quando você faz.</p>
      <button className="link sm" style={{ alignSelf: "flex-start" }} onClick={pause}>Pausar trilha</button>
    </div>
  );
}

/** Lista de trilhas para começar ou voltar. */
function TrailList({ active }: { active: Trail | null }) {
  const { state, run } = useApp();
  const start = (t: Trail) => {
    track("trilha:comecar");
    run(api(`/trails/${t.id}`, { method: "POST" }), active ? `Trilha ${t.name} ativa. ${active.name} ficou pausada, sem perder nada.` : `Trilha ${t.name} começou. O primeiro passo já está aqui.`);
  };
  const [focus] = useFocus();
  // com o Meu foco ligado, as trilhas do foco vêm primeiro (as outras continuam na lista)
  const rank = (t: Trail) => (focus && FOCUS_TRAILS.includes(t.id) ? FOCUS_TRAILS.indexOf(t.id) : FOCUS_TRAILS.length);
  const list = TRAILS.filter(t => t !== active).sort((a, b) => rank(a) - rank(b));
  if (!list.length) return null;
  return (
    <div className="list">{list.map(t => {
      const p = progressOf(state, t);
      const st = trailStatus(state, t, p);
      const mentor = MENTOR_BY_ID[t.mentor];
      return (
        <div key={t.id} className="li" data-trail-item={t.id} style={{ alignItems: "flex-start" }}>
          {!state.profile.rpgHidden && mentor ? <MentorSprite m={mentor} size={44} /> : <span className="ic"><Icon n="target" /></span>}
          <div className="tx" style={{ flex: 1 }}>
            <b>{t.name}</b>
            <span style={{ whiteSpace: "normal" }}>{st.done ? "Trilha concluída." : p ? `Pausada no passo ${st.step + 1} de ${st.total}.` : `${t.goal} ${st.total} passos, sem prazo.`}</span>
            {st.done && <details className="daymore">
              <summary className="link sm">Ver os passos</summary>
              <StepList t={t} done={st.total} />
            </details>}
          </div>
          {!st.done && <button className="btn sm" onClick={() => start(t)}>{p ? "Voltar" : "Começar"}</button>}
        </div>
      );
    })}</div>
  );
}

/** Cartão "Trilhas" do Mapa. */
export function TrailsCard() {
  const { state } = useApp();
  const active = activeTrail(state, TRAILS);
  return (
    <section id="trilhas" aria-labelledby="trilhas-t" style={{ marginBottom: 18 }}>
      {/* a página já se chama Trilhas: o título da seção fica só para leitores de tela */}
      <h2 id="trilhas-t" className="sr-only">Trilhas</h2>
      {active ? <ActiveTrail t={active} /> : <p className="mut sm" style={{ marginBottom: 8 }}>Um caminho com começo, meio e fim para um objetivo real: entender, treinar em casa e levar para a vida. Uma de cada vez, no seu ritmo.</p>}
      {active && TRAILS.length > 1 && <p className="xs mut" style={{ margin: "12px 0 6px" }}>Outras trilhas (começar uma pausa a atual, sem perder nada)</p>}
      <TrailList active={active} />
    </section>
  );
}

/** "Sua trilha" no Hoje (docs/specs/trilhas-a-vista.md): o passo atual da trilha ativa, com um botão.
    Aparece quando a trilha ainda não está na Meta de hoje (ex.: começou hoje). */
export function TodayTrail({ t }: { t: Trail }) {
  const { state } = useApp();
  const st = trailStatus(state, t, progressOf(state, t));
  const cur = trailSteps(t)[st.step];
  if (!cur) return null;
  return (
    <div className="card flat" data-testid="today-trail" data-trail={t.id} style={{ marginTop: 14 }}>
      <div className="row between"><p className="xs mut"><Icon n="compass" /> Sua trilha · {t.name}</p><span className="chip">{st.step} de {st.total}</span></div>
      <div className="row" style={{ alignItems: "center", marginTop: 6 }}>
        <div style={{ flex: 1, minWidth: 0 }}><b>{cur.title}</b><p className="sm mut">{cur.text}{st.need > 1 ? ` (${st.have} de ${st.need})` : ""}</p></div>
        <StepButton t={t} index={st.step} />
      </div>
      <a className="link sm" href="/mapa/#trilhas" style={{ alignSelf: "flex-start" }}>Ver a trilha</a>
    </div>
  );
}
