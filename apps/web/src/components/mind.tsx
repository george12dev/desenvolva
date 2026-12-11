"use client";
/* Player de mindfulness com instruções que mudam com o tempo, sino suave no início e no fim
   e voz guiada opcional (para praticar de olhos fechados). */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { act } from "@/lib/api";
import { useApp } from "./app-context";
import { Icon } from "./ui";
import { GearTips } from "./equipment";
import { nextVoice, say, setVoiceOn, stopVoice, voiceCount, voiceIsNatural, voiceName, voiceOn, voiceSupported } from "@/lib/voice";
import { VOICE_LINES, spokenCue } from "@desenvolva/shared";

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

  const [voice, setVoice] = useState(() => voiceOn());
  const canVoice = voiceSupported();
  const [vName, setVName] = useState<string | null>(null);
  const [vCount, setVCount] = useState(0);
  const [vNatural, setVNatural] = useState(true);
  const step = Math.min(m.cues.length - 1, Math.floor(el / (total / m.cues.length)));
  const spoken = useRef(-1);
  const closing = useRef(false);

  useEffect(() => {
    try { audio.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)(); } catch { audio.current = null; }
    bell(audio.current);
    // Depois do sino, a voz apresenta a prática e lê o primeiro passo.
    const t = setTimeout(() => { spoken.current = 0; say(...VOICE_LINES.intro(m.name), ...spokenCue(m.cues[0])); }, 1500);
    // As vozes chegam depois em alguns navegadores: mostra o nome da voz quando aparecer.
    const show = () => { setVName(voiceName()); setVCount(voiceCount()); setVNatural(voiceIsNatural()); };
    show(); const t2 = setTimeout(show, 1200);
    if (canVoice) window.speechSynthesis.addEventListener?.("voiceschanged", show);
    return () => { clearTimeout(t); clearTimeout(t2); if (canVoice) window.speechSynthesis.removeEventListener?.("voiceschanged", show); if (!closing.current) stopVoice(); audio.current?.close().catch(() => {}); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => setEl(v => v + 1), 1000);
    return () => clearInterval(t);
  }, [run]);
  // Cada passo novo é lido uma vez, no ritmo do tempo da prática.
  useEffect(() => {
    if (spoken.current < 0 || step === spoken.current || el >= total) return;
    spoken.current = step; say(...spokenCue(m.cues[step]));
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  // Mantém a tela acesa durante a prática, para o tempo e a voz não pararem com os olhos fechados.
  useEffect(() => {
    if (!run || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null, gone = false;
    navigator.wakeLock.request("screen").then(l => { if (gone) l.release().catch(() => {}); else lock = l; }).catch(() => {});
    return () => { gone = true; lock?.release().catch(() => {}); };
  }, [run]);
  const end = (secs: number) => { if (ended.current) return; ended.current = true; sheet(<MindLog id={id} planned={total} secs={secs} />); };
  useEffect(() => {
    if (el < total) return;
    bell(audio.current); closing.current = true;
    say(...VOICE_LINES.end);
    end(total);
  }, [el]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleRun = () => {
    if (run) say(...VOICE_LINES.paused);
    else { spoken.current = step; say(...VOICE_LINES.resume, ...spokenCue(m.cues[step])); }
    setRun(!run);
  };
  const toggleVoice = () => {
    const on = !voice; setVoiceOn(on); setVoice(on);
    if (on) { spoken.current = step; say(...VOICE_LINES.on, ...(run ? spokenCue(m.cues[step]) : [])); }
  };

  const left = Math.max(0, total - el);
  const cue = m.cues[step];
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
          <button className="btn" onClick={toggleRun}><Icon n={run ? "pause" : "play"} />{run ? "Pausar" : "Continuar"}</button>
          <button className="btn pri" onClick={() => { stopVoice(); end(el); }}>Encerrar e registrar</button>
        </div>
        {canVoice && (
          <button className="btn ghost sm" onClick={toggleVoice} aria-pressed={voice}>
            <Icon n={voice ? "sound" : "mute"} />{voice ? "Voz guiada ligada" : "Voz guiada desligada"}
          </button>
        )}
        {canVoice && voice && vName && (
          <p className="xs dim">
            Voz: {vName}{vCount > 1 && <> · <button className="link xs" onClick={() => { setVName(nextVoice()); setVNatural(voiceIsNatural()); }}>Ouvir outra voz</button></>}
            {!vNatural && <><br />Dica: a voz fica mais natural no navegador Edge, ou baixando uma voz “Melhorada” nos ajustes de fala do aparelho.</>}
          </p>
        )}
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
    await reward(act("/mindfulness", { practiceId: id, plannedSecs: planned, secs: Math.max(secs, 30), note }), "Prática registrada.", { ask: "pausa" });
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
