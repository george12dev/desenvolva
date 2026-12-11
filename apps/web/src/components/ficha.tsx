"use client";
/* Partes da Ficha (Jornada) que também aparecem em outros lugares: os atributos. */
import Link from "next/link";
import { skillLevel, skillPoints } from "@desenvolva/shared";
import { useApp } from "./app-context";
import { SkillIcon } from "./ui";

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
