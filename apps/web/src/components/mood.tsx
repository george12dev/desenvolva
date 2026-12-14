"use client";
/* Como estou agora (spec docs/specs/como-estou-agora.md): ansiedade 0–10 e humor opcional, quantas vezes quiser.
   Depois de registrar, UMA sugestão conforme a ansiedade. Nunca dá XP, sem sequência e sem cobrança. */
import { MOOD_FACES, MOOD_SCALE, SUPPORT_TEXT, moodFace, moodTip, moodWeek, moodWeekText, todayMoods, type Mood } from "@desenvolva/shared";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { track } from "@/lib/usage";
import { unlockSound } from "@/lib/voice";
import { useApp } from "./app-context";
import { KitSheet } from "./kit";
import { MindPlayer } from "./mind";
import { Icon } from "./ui";

const hour = (ts: number, tz?: string) => new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: tz });

/** Linha discreta no Hoje, logo acima do Kit. */
export function MoodButton() {
  const { state, sheet } = useApp();
  const today = todayMoods(state.moods ?? [], Date.now(), state.profile.timezone);
  const last = today[today.length - 1];
  return (
    <button className="card flat kitbtn moodbtn" data-testid="mood-button" onClick={() => { track("humor:aberto"); sheet(<MoodSheet />); }}>
      <span className="ic"><Icon n="chart" /></span>
      <span className="tx"><b>Como você está agora?</b>
        <span className="sm mut">{last ? `Hoje: ${today.length} ${today.length === 1 ? "registro" : "registros"}, o último ${last.anxiety} de 10.` : "Ansiedade e humor em 2 toques, quantas vezes quiser."}</span></span>
      <Icon n="arrow" />
    </button>
  );
}

/** Folha: registrar e, depois, a sugestão e o dia. */
export function MoodSheet() {
  const { state, run } = useApp();
  // registros de antes desta folha: a sugestão usa eles + o novo (vale também offline, quando o estado não volta)
  const [before] = useState<Mood[]>(() => state.moods ?? []);
  const [anxiety, setAnxiety] = useState<number | null>(null);
  const [mood, setMood] = useState<number | null>(null);
  const [saved, setSaved] = useState<Mood | null>(null);

  const save = async () => {
    if (anxiety == null) return;
    const ok = await run(api("/moods", { method: "POST", body: { anxiety, mood } }));
    if (ok) { track("humor:registrado"); setSaved({ id: "novo", ts: Date.now(), anxiety, mood }); }
  };

  if (saved) return <MoodResult moods={[...before, saved]} />;
  return (
    <div className="mood" data-testid="mood-sheet">
      <p className="xs mut">Como estou agora · não vale XP</p>
      <h2 style={{ marginBottom: 12 }}>Como você está agora?</h2>
      <h3 id="mood-a" className="sm" style={{ margin: "0 0 8px" }}>Ansiedade agora</h3>
      <div className="scale" role="group" aria-labelledby="mood-a">
        {Array.from({ length: 11 }, (_, n) => (
          <button key={n} type="button" className={`chip ${anxiety === n ? "sel" : ""}`} aria-pressed={anxiety === n} onClick={() => setAnxiety(n)}>{n}</button>
        ))}
      </div>
      <div className="row between" style={{ marginTop: 6 }}><span className="xs dim">{MOOD_SCALE[0]}</span><span className="xs dim">{MOOD_SCALE[1]}</span></div>
      <h3 id="mood-h" className="sm" style={{ margin: "16px 0 8px" }}>Humor <span className="mut">(se quiser)</span></h3>
      <div className="faces" role="group" aria-labelledby="mood-h">
        {MOOD_FACES.map(f => (
          <button key={f.v} type="button" className={`chip ${mood === f.v ? "sel" : ""}`} aria-pressed={mood === f.v} aria-label={f.label} title={f.label}
            onClick={() => setMood(mood === f.v ? null : f.v)}><span aria-hidden="true">{f.face}</span></button>
        ))}
      </div>
      <button className="btn pri full" style={{ marginTop: 16 }} disabled={anxiety == null} onClick={save}>Registrar</button>
      <p className="xs dim" style={{ marginTop: 10 }}>Pode registrar quantas vezes quiser. Não existe número certo, e não registrar não muda nada.</p>
    </div>
  );
}

/** Depois de registrar: UMA sugestão e os registros de hoje. */
function MoodResult({ moods }: { moods: Mood[] }) {
  const { state, sheet, closeSheet } = useApp();
  const tz = state.profile.timezone;
  const tip = moodTip(moods)!;
  const today = todayMoods(moods, Date.now(), tz);
  const act = () => {
    track("humor:sugestao");
    if (tip.action === "meta") { closeSheet(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else if (tip.action === "kit") sheet(<KitSheet />);
    else { unlockSound(); sheet(<MindPlayer id="m1" mins={3} />); }
  };
  return (
    <div className="mood" data-testid="mood-result" data-level={tip.level}>
      <p className="xs mut">Anotado · ansiedade {today[today.length - 1]!.anxiety} de 10</p>
      <section className="card hardmoment" style={{ marginTop: 8 }} data-testid="mood-tip">
        <h3 style={{ fontSize: 17, margin: "0 0 6px" }}>{tip.title}</h3>
        <p className="sm" style={{ margin: "0 0 12px" }}>{tip.text}</p>
        <button className="btn pri full" onClick={act}>{tip.action === "respirar" && <Icon n="wave" />}{tip.button}</button>
      </section>
      {tip.support && <p className="sm" data-testid="mood-support" style={{ marginTop: 12 }}>{SUPPORT_TEXT}</p>}
      <h4 className="sm" style={{ margin: "16px 0 6px" }}>Seu dia</h4>
      <ul className="moodday" data-testid="mood-today">{today.map((m, i) => (
        <li key={i}><span className="xs mut">{hour(m.ts, tz)}</span><b>{m.anxiety}</b>{moodFace(m.mood) && <span aria-label={moodFace(m.mood)!.label}>{moodFace(m.mood)!.face}</span>}</li>
      ))}</ul>
      <Link className="link sm" href="/evolucao/#humor" onClick={closeSheet}>Ver a semana na Evolução</Link>
    </div>
  );
}

/** Evolução: média de cada um dos últimos 7 dias, ao lado de quantas práticas o dia teve. Só mostra, não explica. */
export function MoodHistory() {
  const { state } = useApp();
  const moods = state.moods ?? [];
  const tz = state.profile.timezone;
  const days = moodWeek(moods, state.xp, Date.now(), tz);
  const wd = (ts: number) => new Date(ts).toLocaleDateString("pt-BR", { weekday: "short", timeZone: tz }).replace(".", "");
  return (
    <div className="card" data-testid="mood-history">
      <p className="sm mut" style={{ marginBottom: 10 }}>Média da ansiedade em cada dia (0 a 10), dos seus registros em “Como você está agora?”. Não vale XP.</p>
      <div className="moodweek" role="img" aria-label={days.map(d => `${wd(d.ts)}: ${d.avg == null ? "sem registro" : `média ${d.avg.toFixed(1)}`}, ${d.practices} práticas`).join("; ")}>
        {days.map(d => (
          <div key={d.key} className="col">
            <span className="xs mut">{d.avg == null ? "–" : d.avg.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</span>
            <div className="bar"><i style={{ height: d.avg == null ? 0 : `${Math.max(4, d.avg * 10)}%` }} /></div>
            <span className="xs dim">{wd(d.ts)}</span>
            <span className="xs dim" title="práticas no dia">{d.practices ? `${d.practices} prát.` : ""}</span>
          </div>
        ))}
      </div>
      <p className="sm" style={{ marginTop: 10 }}>{moodWeekText(moods)}</p>
      {days.some(d => d.practices > 0) && <p className="xs dim" style={{ marginTop: 6 }}>Embaixo de cada dia, quantas práticas você fez nele. Só para comparar com curiosidade: um dia não explica o outro.</p>}
    </div>
  );
}
