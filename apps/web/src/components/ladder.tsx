"use client";
/* Escada de desafios (docs/specs/escada-de-desafios.md): 3 degraus, 3 desafios para escolher;
   o escolhido vira a tarefa de hoje. Subir é um toque seu e só abre com 3 feitos no degrau de baixo. */
import { useEffect, useState } from "react";
import { ladder, ladderCurrent, ladderOptions, placeOptions, pickedToday, LADDER_TO_CLIMB, type LadderStep } from "@desenvolva/shared";
import { api } from "@/lib/api";
import Link from "next/link";
import { useMyPlaces } from "@/lib/places";
import { track } from "@/lib/usage";
import { useApp } from "./app-context";
import { ActivitySheet, ChallengeAim } from "./sheets";
import { Diff, DIFF, Icon } from "./ui";

const KEY = "desenvolva:escada";

/** O degrau escolhido fica só neste aparelho, como a ordem do Kit. */
function useSavedStep(): [number | null, (n: number) => void] {
  const [v, setV] = useState<number | null>(null);
  useEffect(() => { try { setV(Number(localStorage.getItem(KEY)) || null); } catch { setV(null); } }, []);
  return [v, n => { setV(n); try { localStorage.setItem(KEY, String(n)); } catch { /* vale só nesta visita */ } }];
}

export function Ladder({ inSheet }: { inSheet?: boolean }) {
  const { state, content, run, closeSheet, sheet } = useApp();
  const [saved, setSaved] = useSavedStep();
  const [shift, setShift] = useState(0);
  const rungs = ladder(state, content);
  const cur = ladderCurrent(rungs, saved);
  const rung = rungs.find(r => r.step === cur)!;
  const next = rungs.find(r => r.step === cur + 1);
  const [places] = useMyPlaces();
  const options = ladderOptions(state, content, cur, Date.now(), shift, places);
  const placeNames = placeOptions(content).filter(p => places.includes(p.id)).map(p => p.name);
  const picked = pickedToday(state);
  const go = (s: LadderStep) => { setSaved(s); setShift(0); };
  const choose = async (id: string, name: string) => {
    track("escada:escolhida");
    const ok = await run(api("/me/pick", { method: "POST", body: { id } }), `Tarefa de hoje: ${name}`);
    if (ok && inSheet) closeSheet();
  };
  return (
    <div className="ladder" data-testid="ladder">
      {inSheet && <h2>Sua escada de desafios</h2>}
      <p className="mut sm">Desafios pequenos, do mais leve ao mais intenso. Escolha um e ele vira a tarefa de hoje.</p>
      <ChallengeAim />
      <ol className="rungs" aria-label="Degraus">
        {[...rungs].reverse().map(r => (
          <li key={r.step} className={`${r.step === cur ? "on" : ""} ${r.open ? "" : "shut"}`}>
            <button className="rung" disabled={!r.open} aria-current={r.step === cur ? "step" : undefined} onClick={() => go(r.step)}>
              <span className="rung-n">{r.open ? <Diff d={r.step} /> : <Icon n="lock" />}</span>
              <span className="rung-t"><b>Degrau {r.step} · {DIFF[r.step]}</b>
                <span className="xs mut">{r.open ? `${r.done} de ${r.total} feitos` : `Abre com ${LADDER_TO_CLIMB} feitos no degrau de baixo`}</span></span>
            </button>
          </li>
        ))}
      </ol>
      {next && !next.open && <p className="xs dim">Faltam {Math.max(0, LADDER_TO_CLIMB - rung.done)} desafios neste degrau para abrir o próximo. Sem prazo.</p>}
      {next?.open && saved !== next.step && cur < next.step &&
        <button className="btn" onClick={() => { track("escada:subir"); go(next.step); }}><Icon n="arrow" />Subir para o degrau {next.step}</button>}
      <h3 style={{ margin: "16px 0 8px" }}>Escolha um para hoje</h3>
      <div className="list">
        {options.map(a => {
          const isPick = picked === a.id;
          return (
            <div key={a.id} className="li" data-testid="ladder-option">
              <div className="tx"><b>{a.name}</b><span>{a.desc}</span><span className="xs mut"><Icon n="clock" /> {a.dur} min</span></div>
              <div className="col" style={{ gap: 6, alignItems: "flex-end" }}>
                {isPick ? <span className="chip sel"><Icon n="check" />Tarefa de hoje</span>
                  : <button className="btn sm pri" onClick={() => choose(a.id, a.name)}>Escolher</button>}
                <button className="link xs" onClick={() => sheet(<ActivitySheet id={a.id} />)}>Ver como fazer</button>
              </div>
            </div>
          );
        })}
      </div>
      <button className="link sm" style={{ marginTop: 10 }} onClick={() => setShift(n => n + 1)}><Icon n="shuffle" /> Outros desafios</button>
      <p className="xs mut" data-testid="ladder-places" style={{ marginTop: 10 }}>
        {placeNames.length ? <>Primeiro os desafios de: {placeNames.join(", ")}. </> : <>Quer ver primeiro os desafios dos lugares que pesam para você? </>}
        <Link href="/perfil/#lugares" onClick={() => { if (inSheet) closeSheet(); }}>{placeNames.length ? "Mudar no Perfil" : "Escolher no Perfil"}</Link></p>
      <p className="xs dim" style={{ marginTop: 8 }}>Escolher é opcional, e voltar a um degrau de baixo também vale.</p>
    </div>
  );
}

export function LadderSheet() {
  useEffect(() => { track("escada:aberta"); }, []);
  return <Ladder inSheet />;
}
