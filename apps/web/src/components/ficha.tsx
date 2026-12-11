"use client";
/* Partes da Ficha (Jornada) que também aparecem em outros lugares: atributos e atalhos para um momento difícil. */
import Link from "next/link";
import { MONSTER_BY_ID, skillLevel, skillPoints } from "@desenvolva/shared";
import { useApp } from "./app-context";
import { MindPlayer } from "./mind";
import { ThoughtSheet } from "./bestiary";
import { MonsterSprite } from "./pixel";
import { Icon, SkillIcon } from "./ui";

/** Onde treinar cada atributo. */
const DEST: Record<string, string> = { atencao: "/treinar/?tab=missoes", mindful: "/treinar/?tab=mindfulness", estima: "/treinar/?tab=autoestima", confianca: "/laboratorio/", coragem: "/treinar/?tab=missoes", autonomia: "/biblioteca/?tab=estoicismo" };

/** Os seis atributos: sobem sozinhos com a prática registrada, sem pontos para distribuir nem perder. */
export function Attributes({ title = "Atributos", note = true }: { title?: string; note?: boolean }) {
  const { state, content } = useApp();
  const pts = skillPoints(state);
  return (
    <section aria-labelledby="attrs-t">
      <h2 id="attrs-t" className="sec-t">{title}</h2>
      <div className="attrs">
        {content.skills.map(s => { const l = skillLevel(pts[s.id]); return (
          <Link key={s.id} className="attr" href={DEST[s.id]}>
            <SkillIcon skill={s} /><div><div className="nm">{s.name}</div><div className="lv">Nv {l.lv}</div></div>
            <div className="bar"><i style={{ width: `${l.pct}%`, background: s.color }} /></div>
          </Link>
        ); })}
      </div>
      {note && <p className="xs dim" style={{ marginTop: 10 }}>Nada para distribuir, nada a perder: cada prática registrada soma no atributo que ela treina.</p>}
    </section>
  );
}

/** Atalhos e runas: um toque para respirar, voltar para fora ou responder a um pensamento.
    Runas são as suas próprias respostas das cartas do Bestiário, para ler antes de uma situação difícil. */
export function HardMoment() {
  const { state, sheet } = useApp();
  const runes = Object.entries(state.rpg.cards)
    .map(([mid, rid]) => ({ m: MONSTER_BY_ID[mid], rec: state.rpg.thoughts.find(t => t.id === rid) }))
    .filter((r): r is { m: NonNullable<typeof r.m>; rec: NonNullable<typeof r.rec> } => !!r.m && !!r.rec)
    .slice(0, 3);
  return (
    <section className="card hardmoment" aria-labelledby="hard-t" style={{ marginTop: 16 }}>
      <div className="hd"><h2 id="hard-t" style={{ fontSize: 18 }}>Atalhos e runas</h2><span className="chip">um toque</span></div>
      <div className="quick">
        <button className="btn" onClick={() => sheet(<MindPlayer id="m1" mins={3} />)}><Icon n="wave" />Respirar</button>
        <button className="btn" onClick={() => sheet(<MindPlayer id="m3" mins={3} />)}><Icon n="compass" />Sons ao redor</button>
        <button className="btn" onClick={() => sheet(<ThoughtSheet />)}><Icon n="eye" />Um pensamento apareceu</button>
      </div>
      <h3 style={{ fontSize: 15, margin: "16px 0 8px" }}>Runas</h3>
      {runes.length ? <ul className="runes">{runes.map(({ m, rec }) => (
        <li key={m.id}><MonsterSprite m={m} size={32} /><div><span className="xs mut">Runa do {m.name}</span><q>{rec.response}</q></div></li>
      ))}</ul> : <p className="sm mut">Quando você vence um monstro no Bestiário, a sua resposta vira uma runa aqui, para ler antes de uma situação difícil.</p>}
    </section>
  );
}
