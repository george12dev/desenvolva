"use client";
/* Kit de bolso: as técnicas reais do app, agrupadas pelo momento em que ajudam (antes, na hora, depois).
   Substitui a antiga árvore de habilidades: sem pontos, sem cadeados, sem níveis para subir. O que importa é
   o "use quando" e um toque para praticar. Também guarda os atalhos de um toque e os seus cartões (pensamento
   e resposta), para ler antes de uma situação difícil. Nada aqui mexe em XP. */
import { useRouter } from "next/navigation";
import { APP_AREAS, appAreaOf, AREAS, KIT_MOMENTS, KIT_SITUATIONS, orderKitNow, pocketCards, SKILL_BY_ID, skillUses, type KitNow, type PocketCard, type RpgSkill } from "@desenvolva/shared";
import { useEffect, useState } from "react";
import { useApp } from "./app-context";
import { MindPlayer } from "./mind";
import { unlockSound } from "@/lib/voice";
import { ThoughtSheet } from "./bestiary";
import { ActivitySheet, InventorySheet, JournalSheet, StoicSheet } from "./sheets";
import { ScrollIcon } from "./pixel";
import { NewExperiment } from "./lab";
import { Icon } from "./ui";
import { WhenToUse } from "./skill-hint";
import { RuminationPath } from "./rumination";
import { VigiaGuide } from "./vigia";

const momentOf = (id: string) => KIT_MOMENTS.find(m => m.skills.includes(id));
const colorOf = (sk: RpgSkill) => AREAS.find(a => a.id === sk.area)?.color ?? "var(--blue)";

/** O que abre a prática de uma técnica. */
export function practiceAction(sk: RpgSkill, open: (node: React.ReactNode) => void, go: (href: string) => void) {
  const p = sk.practice;
  switch (p.kind) {
    case "activity": return () => open(<ActivitySheet id={p.id!} />);
    case "mind": return () => { unlockSound(); open(<MindPlayer id={p.id!} mins={5} />); };
    case "stoic": return () => open(<StoicSheet id={p.id!} />);
    case "inventory": return () => open(<InventorySheet />);
    case "journal": return () => open(<JournalSheet />);
    case "thought": return () => open(<ThoughtSheet />);
    case "lab": return () => go("/laboratorio/");
    case "habit": return () => open(<NewExperiment />);
    default: return null;
  }
}

/** Atalhos de um toque: para o momento difícil, sem precisar escolher técnica. Sempre visíveis. */
function Quick() {
  const { sheet } = useApp();
  return (
    <section className="card hardmoment" aria-labelledby="kit-agora-t">
      <div className="hd"><h3 id="kit-agora-t" style={{ fontSize: 16 }}>Agora, num toque</h3><span className="chip">sem escolher nada</span></div>
      <div className="quick">
        <button className="btn" onClick={() => { unlockSound(); sheet(<MindPlayer id="m1" mins={3} />); }}><Icon n="wave" />Respirar</button>
        <button className="btn" onClick={() => { unlockSound(); sheet(<MindPlayer id="m3" mins={3} />); }}><Icon n="compass" />Sons ao redor</button>
        <button className="btn" onClick={() => sheet(<ThoughtSheet />)}><Icon n="eye" />Um pensamento apareceu</button>
      </div>
    </section>
  );
}

/** Seus cartões (spec docs/specs/dentro-fora-habito-cartao.md): na frente o pensamento ansioso, no verso a
    resposta. Vêm sozinhos dos testes concluídos e dos pensamentos respondidos. Toque vira o cartão. */
function PocketCards() {
  const { state } = useApp();
  const cards = pocketCards(state);
  if (cards.length === 0) return null;
  return (
    <details className="kitrow" name="kit" data-testid="pocket-cards">
      <summary><b>Seus cartões</b><span className="xs mut">Leia antes do próximo momento difícil ({cards.length})</span></summary>
      <ul className="pcards">{cards.map(c => <li key={c.id}><FlipCard c={c} /></li>)}</ul>
    </details>
  );
}

function FlipCard({ c }: { c: PocketCard }) {
  const [back, setBack] = useState(false);
  return (
    <button type="button" className="pcard" aria-pressed={back} onClick={() => setBack(!back)}>
      <span className="side">{back ? (c.tested ? "O que você testou" : "Sua resposta") : "O pensamento"}</span>
      <q>{back ? c.back : c.front}</q>
      <span className="turn">{back ? (c.where ? `Testado em: ${c.where}` : "Toque para ver o pensamento") : "Toque para ver a resposta"}</span>
    </button>
  );
}

/** Botões das técnicas que ajudam numa situação ou num momento. */
function SkillList({ ids }: { ids: string[] }) {
  const { sheet } = useApp();
  return (
    <div className="list">{ids.map(id => SKILL_BY_ID[id]).filter(Boolean).map(sk => (
      <button key={sk.id} className="li" onClick={() => sheet(<SkillDetail id={sk.id} />)} data-skill={sk.id}>
        <span className="ic"><ScrollIcon color={colorOf(sk)} size={30} /></span>
        <div className="tx"><b>{sk.name}</b><span style={{ whiteSpace: "normal" }}>Quando {sk.when}.</span></div>
        <Icon n="arrow" />
      </button>
    ))}</div>
  );
}

/* ---------- "O que está acontecendo agora?" (spec docs/specs/kit-o-que-acontece.md) ---------- */
/** Quantas vezes cada resposta foi tocada neste aparelho: as mais usadas sobem. Fica só no aparelho. */
const NOW_KEY = "desenvolva.kit.agora";
const readCounts = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(NOW_KEY) || "{}"); } catch { return {}; } };
const bump = (id: string) => { try { const c = readCounts(); c[id] = (c[id] ?? 0) + 1; localStorage.setItem(NOW_KEY, JSON.stringify(c)); } catch { /* sem armazenamento: só não reordena */ } };

/** Uma resposta aberta: 1 técnica para fazer agora, os 3 passos e o resto recolhido. */
function NowAnswer({ k, onBack }: { k: KitNow; onBack: () => void }) {
  const { state, sheet, closeSheet } = useApp();
  const router = useRouter();
  const si = KIT_SITUATIONS.find(x => x.id === k.situation)!;
  const sk = SKILL_BY_ID[k.skill!]!;
  const area = APP_AREAS.find(a => a.id === appAreaOf(sk.area));
  const practice = practiceAction(sk, sheet, href => { closeSheet(); router.push(href); });
  const others = si.skills.filter(id => id !== sk.id && SKILL_BY_ID[id])
    .sort((a, b) => skillUses(state, SKILL_BY_ID[b]!) - skillUses(state, SKILL_BY_ID[a]!));
  return (
    <div data-testid="kit-now-answer" data-now={k.id}>
      <button className="link sm" onClick={onBack} style={{ paddingTop: 0 }}><span aria-hidden>←</span> Voltar</button>
      <h3 style={{ fontSize: 18, margin: "0 0 10px" }}>{k.title}</h3>
      <section className="card hardmoment" aria-labelledby="kit-faca-t" style={{ marginTop: 0 }}>
        <p className="xs mut" style={{ margin: 0 }}>Faça isto agora{area ? ` · ${area.name}` : ""}</p>
        <h4 id="kit-faca-t" style={{ fontSize: 17, margin: "2px 0 6px" }}>{sk.name}</h4>
        <p className="sm" style={{ margin: "0 0 12px" }}>{k.doNow ?? sk.example}</p>
        {practice
          ? <button className="btn pri full" onClick={practice}><Icon n="play" />Fazer agora</button>
          : <button className="btn full" onClick={() => sheet(<SkillDetail id={sk.id} />)}>Ver a técnica</button>}
      </section>
      <h4 className="sm" style={{ margin: "16px 0 6px" }}>Em 3 passos</h4>
      <ol className="variants">{si.steps.map((t, i) => <li key={i}><b>{i + 1}</b> <span>{t}</span></li>)}</ol>
      <details className="kitrow" style={{ marginTop: 14 }} data-testid="kit-now-more">
        <summary><b>Ver outras técnicas e frases</b><span className="xs mut">Se essa não couber agora.</span></summary>
        <ul className="kitphrases">{si.phrases.map((t, i) => <li key={i}>{t}</li>)}</ul>
        <SkillList ids={others} />
      </details>
    </div>
  );
}

/** O Kit abre com uma pergunta e poucas respostas. Tudo o que já existia fica em "Outra coisa", recolhido.
    Situações e momentos lá dentro abrem um de cada vez (`name` igual nos <details>). */
export function PocketKit() {
  const { sheet } = useApp();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<KitNow | null>(null);
  useEffect(() => setCounts(readCounts()), []);
  const list = orderKitNow(counts);
  const choose = (k: KitNow) => {
    bump(k.id); setCounts(readCounts());
    if (k.path === "rumination") sheet(<RuminationPath />);
    else if (k.path === "vigia") sheet(<VigiaGuide />);
    else setOpen(k);
  };
  const footer = <p className="xs dim" style={{ marginTop: 14 }}>O Kit não muda o XP de nenhuma prática e não substitui ajuda profissional. Em sofrimento intenso, ligue 188 (CVV, grátis, 24 horas) ou 192 (SAMU).</p>;
  if (open) return <div className="kit" data-testid="pocket-kit"><NowAnswer k={open} onBack={() => setOpen(null)} />{footer}</div>;
  return (
    <div className="kit" data-testid="pocket-kit">
      <h3 style={{ fontSize: 17, margin: "0 0 10px" }}>O que está acontecendo agora?</h3>
      <div className="kitrows" data-testid="kit-now">{list.map((k, i) => (
        <button key={k.id} className="card flat kitbtn" style={{ marginTop: 0 }} data-now={k.id} onClick={() => choose(k)}>
          <span className="tx"><b>{k.title}</b><span className="xs mut">{k.hint}</span></span>
          {i === 0 && (counts[k.id] ?? 0) > 0 && <span className="chip" style={{ fontSize: 12 }}>você usa mais</span>}
          <Icon n="arrow" />
        </button>
      ))}
        <details className="kitrow" data-testid="kit-all">
          <summary><b>Outra coisa</b><span className="xs mut">Ver tudo do Kit: atalhos, seus cartões, situações e momentos.</span></summary>
          <div style={{ paddingBottom: 14 }}>
            <Quick />
            <div className="kitrows" style={{ marginTop: 8 }}><PocketCards /></div>
            <h4 className="sm" style={{ margin: "18px 0 8px" }}>Por situação</h4>
            <div className="kitrows" data-testid="kit-situations">{KIT_SITUATIONS.map(si => (
              <details key={si.id} className="kitrow" name="kit" data-situation={si.id}>
                <summary><b>{si.title}</b><span className="xs mut">{si.hint}</span></summary>
                <ol className="variants">{si.steps.map((t, i) => <li key={i}><b>{i + 1}</b> <span>{t}</span></li>)}</ol>
                <h4 className="sm" style={{ margin: "14px 0 6px" }}>Exemplos para usar</h4>
                <ul className="kitphrases">{si.phrases.map((t, i) => <li key={i}>{t}</li>)}</ul>
                <h4 className="sm" style={{ margin: "14px 0 6px" }}>Técnicas que ajudam</h4>
                <SkillList ids={si.skills} />
              </details>
            ))}</div>
            <h4 className="sm" style={{ margin: "18px 0 8px" }}>Por momento</h4>
            <div className="kitrows">{KIT_MOMENTS.map(mo => (
              <details key={mo.id} className="kitrow" name="kit" data-moment={mo.id}>
                <summary><b>{mo.title}</b><span className="xs mut">{mo.hint}</span></summary>
                <SkillList ids={mo.skills} />
              </details>
            ))}</div>
          </div>
        </details>
      </div>
      {footer}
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
      {sk.examples.length > 1 && <>
        <h4 className="sm" style={{ margin: "0 0 6px" }}>Mais exemplos</h4>
        <ul className="kitphrases" data-testid="more-examples" style={{ marginBottom: 14 }}>{sk.examples.slice(1).map((t, i) => <li key={i}>{t}</li>)}</ul>
      </>}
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
