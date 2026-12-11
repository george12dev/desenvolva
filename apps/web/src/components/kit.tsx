"use client";
/* Kit de bolso: as técnicas reais do app, agrupadas pelo momento em que ajudam (antes, na hora, depois).
   Substitui a antiga árvore de habilidades: sem pontos, sem cadeados, sem níveis para subir. O que importa é
   o "use quando" e um toque para praticar. Também guarda os atalhos de um toque e as suas runas (as suas
   respostas das cartas do Bestiário), para ler antes de uma situação difícil. Nada aqui mexe em XP. */
import { useRouter } from "next/navigation";
import { AREAS, KIT_MOMENTS, MONSTER_BY_ID, SKILL_BY_ID, skillUses, type RpgSkill } from "@desenvolva/shared";
import { useApp } from "./app-context";
import { MindPlayer } from "./mind";
import { ThoughtSheet } from "./bestiary";
import { ActivitySheet, InventorySheet, JournalSheet, StoicSheet } from "./sheets";
import { MonsterSprite, ScrollIcon } from "./pixel";
import { Icon } from "./ui";
import { WhenToUse } from "./skill-hint";

const momentOf = (id: string) => KIT_MOMENTS.find(m => m.skills.includes(id));
const colorOf = (sk: RpgSkill) => AREAS.find(a => a.id === sk.area)?.color ?? "var(--blue)";

/** O que abre a prática de uma técnica. */
export function practiceAction(sk: RpgSkill, open: (node: React.ReactNode) => void, go: (href: string) => void) {
  const p = sk.practice;
  switch (p.kind) {
    case "activity": return () => open(<ActivitySheet id={p.id!} />);
    case "mind": return () => open(<MindPlayer id={p.id!} mins={5} />);
    case "stoic": return () => open(<StoicSheet id={p.id!} />);
    case "inventory": return () => open(<InventorySheet />);
    case "journal": return () => open(<JournalSheet />);
    case "thought": return () => open(<ThoughtSheet />);
    case "lab": return () => go("/laboratorio/");
    default: return null;
  }
}

/** Atalhos de um toque e runas: para o momento difícil, sem precisar escolher técnica. */
function Quick() {
  const { state, sheet } = useApp();
  const runes = Object.entries(state.rpg.cards)
    .map(([mid, rid]) => ({ m: MONSTER_BY_ID[mid], rec: state.rpg.thoughts.find(t => t.id === rid) }))
    .filter((r): r is { m: NonNullable<typeof r.m>; rec: NonNullable<typeof r.rec> } => !!r.m && !!r.rec)
    .slice(0, 3);
  return (
    <section className="card hardmoment" aria-labelledby="kit-agora-t">
      <div className="hd"><h3 id="kit-agora-t" style={{ fontSize: 16 }}>Agora, num toque</h3><span className="chip">sem escolher nada</span></div>
      <div className="quick">
        <button className="btn" onClick={() => sheet(<MindPlayer id="m1" mins={3} />)}><Icon n="wave" />Respirar</button>
        <button className="btn" onClick={() => sheet(<MindPlayer id="m3" mins={3} />)}><Icon n="compass" />Sons ao redor</button>
        <button className="btn" onClick={() => sheet(<ThoughtSheet />)}><Icon n="eye" />Um pensamento apareceu</button>
      </div>
      {runes.length > 0 && <>
        <h4 className="sm" style={{ margin: "14px 0 8px" }}>Suas runas: o que você já respondeu</h4>
        <ul className="runes">{runes.map(({ m, rec }) => (
          <li key={m.id}><MonsterSprite m={m} size={32} /><div><span className="xs mut">Para o {m.name}</span><q>{rec.response}</q></div></li>
        ))}</ul>
      </>}
    </section>
  );
}

export function PocketKit() {
  const { sheet } = useApp();
  return (
    <div className="kit" data-testid="pocket-kit">
      <p className="mut sm" style={{ margin: "0 0 12px" }}>Técnicas curtas para levar para fora do app. Todas abertas, sem pontos: escolha pelo momento e use quando precisar.</p>
      <Quick />
      {KIT_MOMENTS.map(mo => (
        <section key={mo.id} className="kit-moment" aria-labelledby={`kit-${mo.id}`}>
          <h3 id={`kit-${mo.id}`} className="sec-t" style={{ fontSize: 16, margin: "20px 0 2px" }}>{mo.title}</h3>
          <p className="xs mut" style={{ margin: "0 0 8px" }}>{mo.hint}</p>
          <div className="card flat"><div className="list">{mo.skills.map(id => SKILL_BY_ID[id]).filter(Boolean).map(sk => (
            <button key={sk.id} className="li" onClick={() => sheet(<SkillDetail id={sk.id} />)} data-skill={sk.id}>
              <span className="ic"><ScrollIcon color={colorOf(sk)} size={30} /></span>
              <div className="tx"><b>{sk.name}</b><span style={{ whiteSpace: "normal" }}>Quando {sk.when}.</span></div>
              <Icon n="arrow" />
            </button>
          ))}</div></div>
        </section>
      ))}
      <p className="xs dim" style={{ marginTop: 14 }}>O Kit não muda o XP de nenhuma prática. É um lembrete do que você pode fazer.</p>
    </div>
  );
}

export function SkillDetail({ id }: { id: string }) {
  const { state, sheet, closeSheet } = useApp();
  const router = useRouter();
  const sk = SKILL_BY_ID[id];
  if (!sk) return null;
  const mo = momentOf(id);
  const uses = skillUses(state, sk);
  const practice = practiceAction(sk, sheet, href => { closeSheet(); router.push(href); });
  return (
    <>
      <div className="row" style={{ alignItems: "center", marginBottom: 6 }}>
        <span className="itembox"><ScrollIcon color={colorOf(sk)} size={48} /></span>
        <div><p className="xs mut">Kit de bolso{mo ? ` · ${mo.title}` : ""}</p><h2>{sk.name}</h2></div>
      </div>
      <p className="mut" style={{ margin: "6px 0 0" }}>{sk.desc}</p>
      <WhenToUse skill={sk} />
      {practice && <button className="btn pri full" onClick={practice}><Icon n="play" />Praticar agora</button>}
      <details className="more" style={{ marginTop: 14 }}>
        <summary>Para ir mais fundo</summary>
        <ol className="variants" style={{ marginTop: 10 }}>{sk.levels.map((t, i) => <li key={i}><b>{i + 1}</b> <span>{t}</span></li>)}</ol>
        <p className="xs dim" style={{ marginTop: 8 }}>Do mais simples ao mais desafiador. Use a que couber no dia.</p>
      </details>
      {uses > 0 && <p className="xs mut" style={{ marginTop: 12 }}>Você já praticou esta técnica {uses} {uses === 1 ? "vez" : "vezes"} no app.</p>}
    </>
  );
}

/** O Kit numa folha: abre do Início ("Momento difícil"), com ou sem o RPG visível. */
export function KitSheet() {
  return (
    <>
      <p className="xs mut">Momento difícil</p>
      <h2 style={{ marginBottom: 8 }}>Kit de bolso</h2>
      <PocketKit />
    </>
  );
}
