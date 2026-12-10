"use client";
/* Player de mindfulness com instruções que mudam com o tempo e sino suave no início e no fim. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { act } from "@/lib/api";
import { useApp } from "./app-context";
import { Icon } from "./ui";
import { GearTips } from "./equipment";

function bell(ctx: AudioContext | null) {
  if (!ctx) return;
  try {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 528; o.type = "sine";
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 3);
  } catch { /* sem áudio */ }
}

export function MindPlayer({ id, mins }: { id: string; mins: number }) {
  const { MP, sheet } = useApp();
  const m = MP[id];
  const total = mins * 60;
  const [el, setEl] = useState(0);
  const [run, setRun] = useState(true);
  const audio = useRef<AudioContext | null>(null);
  const ended = useRef(false);

  useEffect(() => {
    try { audio.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); } catch { audio.current = null; }
    bell(audio.current);
    return () => { audio.current?.close().catch(() => {}); };
  }, []);
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => setEl(v => v + 1), 1000);
    return () => clearInterval(t);
  }, [run]);
  const end = (secs: number) => { if (ended.current) return; ended.current = true; sheet(<MindLog id={id} planned={total} secs={secs} />); };
  useEffect(() => { if (el >= total) { bell(audio.current); end(total); } }, [el]); // eslint-disable-line react-hooks/exhaustive-deps

  const left = Math.max(0, total - el);
  const cue = m.cues[Math.min(m.cues.length - 1, Math.floor(el / (total / m.cues.length)))];
  return (
    <div data-timer-running>
      <p className="xs mut">{mins} minutos</p>
      <h2>{m.name}</h2>
      <p className="mut sm">{m.goal}</p>
      {el < 20 && <GearTips context="mind" />}
      <div className="timer">
        <div className={`breath ${run ? "go" : ""}`}><b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</b></div>
        <p className="cue" aria-live="polite">{cue}</p>
        <div className="row">
          <button className="btn" onClick={() => setRun(!run)}><Icon n={run ? "pause" : "play"} />{run ? "Pausar" : "Continuar"}</button>
          <button className="btn pri" onClick={() => end(el)}>Encerrar e registrar</button>
        </div>
        <p className="xs dim">Pode encerrar quando quiser. Conta como prática do mesmo jeito.</p>
      </div>
    </div>
  );
}

function MindLog({ id, planned, secs }: { id: string; planned: number; secs: number }) {
  const { MP, reward } = useApp();
  const m = MP[id];
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true);
    const note = String(new FormData(e.currentTarget).get("note") || "").trim();
    await reward(act("/mindfulness", { practiceId: id, plannedSecs: planned, secs: Math.max(secs, 30), note }), "Prática registrada.");
    setBusy(false);
  };
  return (
    <>
      <h2>Prática concluída</h2>
      <p className="mut sm" style={{ marginBottom: 14 }}>{m.name} · {Math.max(1, Math.round(secs / 60))} min. Se a mente fugiu muitas vezes, você praticou muitas vezes.</p>
      <form className="stack" onSubmit={submit}>
        <label className="f">O que você notou? (opcional)<textarea name="note" placeholder="Ex.: muitos pensamentos sobre o trabalho, voltei para a respiração várias vezes." /></label>
        <button className="btn pri full" type="submit" disabled={busy}>Registrar prática</button>
      </form>
    </>
  );
}
