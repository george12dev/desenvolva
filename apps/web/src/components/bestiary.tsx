"use client";
/* Bestiário e Cartas de Aprendizado. Monstros são padrões de pensamento, nunca pessoas. */
import { useState } from "react";
import { ITEM_BY_ID, MONSTERS, MONSTER_BY_ID, bestiary, capReached, type Monster, type ThoughtRecord } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "./app-context";
import { MonsterSprite } from "./pixel";
import { Icon, ago } from "./ui";
import { GearTips } from "./equipment";

/** Carta: o monstro e a sua resposta a ele. */
export function LearningCard({ monsterId, rec, small }: { monsterId: string; rec: ThoughtRecord; small?: boolean }) {
  const m = MONSTER_BY_ID[monsterId];
  if (!m) return null;
  return (
    <figure className={`lcard ${small ? "small" : ""}`} style={{ ["--mc" as string]: m.look.body }}>
      <div className="art"><MonsterSprite m={m} size={small ? 40 : 64} /></div>
      <figcaption>
        <span className="xs mut">Carta · {m.name}</span>
        <q>{rec.response}</q>
        <span className="xs dim">{rec.kind === "acao" ? "Ação feita mesmo assim" : "Outra visão"}</span>
      </figcaption>
    </figure>
  );
}

/** Carta grande (Bestiário): o monstro e, como efeito, a sua resposta.
    Mostra também em que item ela está encaixada. */
function BigCard({ m, rec, wins }: { m: Monster; rec: ThoughtRecord; wins: number }) {
  const { state } = useApp();
  const where = Object.entries(state.rpg.sockets).filter(([, mid]) => mid === m.id).map(([k]) => ITEM_BY_ID[k.split(":")[0]]).filter(Boolean);
  return (
    <figure className="bigcard" style={{ ["--mc" as string]: m.look.body }}>
      <div className="in">
        <div className="row between" style={{ alignItems: "baseline" }}><b className="nm">Carta {m.name}</b><span className="xs gold">{wins} {wins === 1 ? "vitória" : "vitórias"}</span></div>
        <div className="art"><MonsterSprite m={m} size={104} /></div>
        <figcaption>
          <span className="xs mut">{m.pattern}</span>
          <span className="effect"><span className="lab">Efeito da carta · sua resposta</span><q>{rec.response}</q><span className="xs mut">{rec.kind === "acao" ? "Ação feita mesmo assim" : "Outra visão"}</span></span>
          <span className="xs mut">{where.length ? `Encaixada em: ${where.map(i => i!.name).join(", ")}` : "Ainda não encaixada. Itens com encaixe, em Equipar, recebem cartas."}</span>
        </figcaption>
      </div>
    </figure>
  );
}

/** Registrar pensamento: escolher o monstro, escrever o pensamento (opcional) e responder. */
export function ThoughtSheet({ monsterId }: { monsterId?: string }) {
  const { state, reward } = useApp();
  const [mid, setMid] = useState(monsterId ?? "");
  const [thought, setThought] = useState("");
  const [response, setResponse] = useState("");
  const [kind, setKind] = useState<"visao" | "acao">("visao");
  const [busy, setBusy] = useState(false);
  const m = MONSTER_BY_ID[mid];
  const capped = capReached(state, "thought");
  const first = m && !state.rpg.cards[m.id];
  const save = async () => {
    setBusy(true);
    await reward(api("/rpg/thoughts", { method: "POST", body: { monsterId: mid, thought, response, kind } }), first ? `Primeira vitória sobre ${m.name}: carta nova!` : `${m.name} vencido.`);
    setBusy(false);
  };
  if (!m) return (
    <>
      <p className="xs mut">Registrar pensamento</p>
      <h2>Qual monstro apareceu?</h2>
      <p className="mut sm" style={{ margin: "6px 0 14px" }}>Monstros são padrões de pensamento que se repetem. Dar nome a eles já ajuda a ver o pensamento como pensamento, não como fato.</p>
      <div className="mgrid" role="group" aria-label="Monstros">{MONSTERS.map(x => (
        <button key={x.id} type="button" className="mopt" onClick={() => setMid(x.id)}>
          <MonsterSprite m={x} size={48} />
          <span className="tx"><b>{x.name}</b><span>“{x.says[0]}”</span></span>
        </button>
      ))}</div>
    </>
  );
  return (
    <>
      <div className="row" style={{ alignItems: "center", marginBottom: 8 }}>
        <MonsterSprite m={m} size={64} />
        <div><p className="xs mut">{m.pattern}</p><h2>{m.name}</h2></div>
      </div>
      <p className="mut sm">{m.desc}</p>
      {!monsterId && <button className="link sm" onClick={() => setMid("")}>Trocar de monstro</button>}
      <GearTips context="thought" />
      <div className="stack" style={{ marginTop: 14 }}>
        <label className="f">O que ele disse? (opcional)<textarea value={thought} onChange={e => setThought(e.target.value)} maxLength={500} placeholder={m.says[0]} /></label>
        <div role="radiogroup" aria-label="Tipo de resposta" className="chips">
          <button type="button" role="radio" aria-checked={kind === "visao"} className={`chip ${kind === "visao" ? "sel" : ""}`} onClick={() => setKind("visao")}>Outra visão</button>
          <button type="button" role="radio" aria-checked={kind === "acao"} className={`chip ${kind === "acao" ? "sel" : ""}`} onClick={() => setKind("acao")}>Fiz mesmo assim</button>
        </div>
        <label className="f">{kind === "visao" ? "Sua resposta" : "O que você fez mesmo assim"}
          <textarea value={response} onChange={e => setResponse(e.target.value)} maxLength={1000} required />
        </label>
        {kind === "visao" && <p className="xs mut">Pergunta que ajuda: {m.question}</p>}
        <button className="btn pri full" disabled={busy || !response.trim()} onClick={save}>{busy ? "Salvando…" : "Registrar"}</button>
        <p className="xs dim">{capped ? "Você já ganhou o XP de pensamentos de hoje. O registro é guardado do mesmo jeito." : "Vale XP de reflexão (até 3 por dia). Não importa se o pensamento passou ou não: o que conta é nomear e responder."}</p>
      </div>
    </>
  );
}

export function MonsterSheet({ id }: { id: string }) {
  const { state, sheet, run } = useApp();
  const b = bestiary(state.rpg).find(x => x.monster.id === id)!;
  const m = b.monster;
  return (
    <>
      <div className="row" style={{ alignItems: "center", marginBottom: 8 }}>
        <MonsterSprite m={m} size={72} known={b.known} />
        <div><p className="xs mut">{m.pattern}</p><h2>{m.name}</h2>{b.known && <span className="chip sel">Conhecido</span>}</div>
      </div>
      <p className="mut">{m.desc}</p>
      <p className="sm" style={{ margin: "10px 0" }}>Costuma dizer: {m.says.map(x => `“${x}”`).join(" ")}</p>
      {b.card && <><h3 style={{ fontSize: 15, margin: "14px 0 10px" }}>Sua carta</h3><BigCard m={m} rec={b.card} wins={b.records.length} /></>}
      {b.records.length > 1 && <>
        <h3 style={{ fontSize: 15, margin: "16px 0 6px" }}>Outras respostas suas</h3>
        <div className="list">{b.records.filter(r => r.id !== b.card?.id).map(r => (
          <div key={r.id} className="li" style={{ alignItems: "flex-start" }}>
            <div className="tx"><b style={{ fontWeight: 400, whiteSpace: "normal" }}>{r.response}</b><span>{ago(r.ts)}</span></div>
            <button className="btn sm" onClick={() => run(api(`/rpg/cards/${m.id}`, { method: "PUT", body: { thoughtId: r.id } }), "Carta atualizada.")}>Usar na carta</button>
          </div>
        ))}</div>
      </>}
      <button className="btn pri full" style={{ marginTop: 16 }} onClick={() => sheet(<ThoughtSheet monsterId={m.id} />)}>{b.known ? "Responder de novo" : "Registrar este pensamento"}</button>
    </>
  );
}

export function Bestiary() {
  const { state, sheet } = useApp();
  const list = bestiary(state.rpg);
  const known = list.filter(b => b.known).length;
  return (
    <>
      <button className="btn pri big" style={{ marginTop: 6 }} onClick={() => sheet(<ThoughtSheet />)}><Icon n="eye" />Um monstro apareceu agora</button>
      <p className="xs dim" style={{ margin: "8px 2px 0" }}>Monstros são padrões de pensamento, nunca pessoas. Vencer é dar nome ao pensamento e escrever outra visão ou o que você fez mesmo assim.</p>
      <div className="row between wrap" style={{ margin: "24px 0 10px", gap: 8 }}>
        <h2 className="sec-t" style={{ margin: 0 }}>Bestiário</h2>
        <span className="chip">{known} de {list.length}</span>
      </div>
      <p className="mut sm" style={{ marginBottom: 12 }}>{known ? "Toque num monstro para ver a sua carta." : "Quando um aparecer, dê nome a ele e responda."} Cada primeira vitória vira uma carta com a sua resposta. Os que você ainda não viu ficam como silhueta, sem pressa.</p>
      <div className="beasts">{list.map(b => (
        <button key={b.monster.id} className={`beast ${b.known ? "" : "off"} ${b.card ? "card-on" : ""}`} onClick={() => sheet(<MonsterSheet id={b.monster.id} />)}>
          <MonsterSprite m={b.monster} size={56} known={b.known} />
          <b>{b.monster.name}</b>
          <span className={`xs ${b.card ? "gold" : "mut"}`}>{b.known ? (b.card ? "Carta obtida" : "Conhecido") : "Ainda não visto"}</span>
        </button>
      ))}</div>
    </>
  );
}
