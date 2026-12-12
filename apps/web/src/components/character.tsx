"use client";
/* Personagem: ficha (classe, nível de base e de classe) e escolha de classe. */
import { useState } from "react";
import Link from "next/link";
import { ADVANCE_AT, AREAS, CLASS_BY_ID, charInfo, levelInfo, type RpgClass } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "./app-context";
import { CharSprite, CharacterSprite } from "./pixel";
import { useAppearance } from "@/lib/appearance";
import { SKINS, type Body } from "@/lib/sprite/rig";
import { useGear } from "./equipment";
import { Attributes } from "./ficha";
import { Bar, Icon, fmtD } from "./ui";

export function useChar() {
  const { state, content } = useApp();
  return { ...charInfo(state), title: levelInfo(state, content.levels), hidden: state.profile.rpgHidden };
}

/** Faixa compacta do Início: personagem, níveis e um aviso quando há classe para escolher. */
export function CharStrip() {
  const { sheet } = useApp();
  const c = useChar();
  const gear = useGear();
  return (
    <div className="card flat lvstrip charstrip" data-tour="level">
      <Link href="/jornada/" className="charlink">
        <span className="sr-only">Ver personagem: </span>
        <span className="mini"><CharacterSprite cls={c.cls} size={44} still gear={gear} /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* um só número visível: o Nível. Nível de classe e título ficam na ficha do Personagem */}
          <div className="row between"><b>Nível {c.base.n}</b><span className="sm"><b className="gold">{c.total}</b> <span className="mut">XP</span></span></div>
          <Bar pct={c.base.pct} color={c.cls.palette.accent} />
          <span className="xs mut">{c.cls.name}{c.base.toNext ? ` · ${c.base.toNext} XP para o nível ${c.base.n + 1}` : ""}</span>
        </div>
        <Icon n="arrow" />
      </Link>
      {c.canAdvance && <button className="btn pri sm" onClick={() => sheet(<ClassChoice />)}><Icon n="spark" />{c.cls.tier === 0 ? "Escolher classe" : "Nova classe"}</button>}
    </div>
  );
}

function Meter({ label, lv, pct, toNext, color, cap }: { label: string; lv: number; pct: number; toNext: number; color: string; cap: number }) {
  return (
    <div className="meter">
      <div className="row between"><span className="sm mut">{label}</span><b>Nv {lv}<span className="xs mut"> / {cap}</span></b></div>
      <Bar pct={pct} color={color} />
      <span className="xs dim">{toNext ? `${toNext} XP até o próximo nível` : "Nível máximo desta etapa"}</span>
    </div>
  );
}

/** Ficha do personagem (Jornada › Ficha). */
export function CharacterPanel() {
  const { sheet } = useApp();
  const c = useChar();
  const gear = useGear();
  const first = c.cls.tier === 2 && CLASS_BY_ID[c.cls.parent ?? ""];
  return (
    <div className="card charsheet">
      <div className="charhead">
        <div className="stage"><CharacterSprite cls={c.cls} size={128} gear={gear} /></div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p className="xs mut">{c.cls.tier === 0 ? "Começo da jornada" : c.cls.tier === 1 ? "Primeira classe" : `Segunda classe${first ? `, depois de ${first.name}` : ""}`}</p>
          <h2 style={{ fontSize: 26 }}>{c.cls.name}</h2>
          <p className="mut sm">{c.cls.archetype}. Título: <b style={{ color: "var(--ink)", fontWeight: 500 }}>{c.title.cur.name}</b></p>
          <div className="stack" style={{ gap: 12, marginTop: 14 }}>
            <Meter label="Nível de base" lv={c.base.n} pct={c.base.pct} toNext={c.base.toNext} color="var(--gold)" cap={99} />
            <Meter label={`Nível de ${c.cls.name}`} lv={c.job.n} pct={c.job.pct} toNext={c.job.toNext} color={c.cls.palette.accent} cap={c.cls.tier === 0 ? 10 : c.cls.tier === 1 ? 50 : 70} />
          </div>
        </div>
      </div>
      <div className="row wrap" style={{ marginTop: 14, gap: 8 }}>
        {c.cls.tier < 2 && !c.canAdvance && (c.needsBoss && c.job.n >= ADVANCE_AT[1] ? <span className="chip">Vença um chefe para liberar a segunda classe</span> : <span className="chip">Próxima classe no nível {ADVANCE_AT[c.cls.tier]}</span>)}
      </div>
      {c.canAdvance && <button className="btn pri full" style={{ marginTop: 14 }} onClick={() => sheet(<ClassChoice />)}><Icon n="spark" />{c.cls.tier === 0 ? "Escolher minha classe" : "Escolher a segunda classe"}</button>}
      {c.canRepick && <p className="xs mut" style={{ marginTop: 12 }}>Mudou de ideia? Você pode <button className="link xs" onClick={() => sheet(<ClassChoice repick />)}>refazer a escolha uma vez</button> até {fmtD(c.repickUntil)}.</p>}
      <div className="row wrap" style={{ marginTop: 14, gap: 8 }}>
        <button type="button" className="btn sm" onClick={() => sheet(<AppearanceSheet />)}><Icon n="user" />Aparência</button>
        <button type="button" className="btn sm" onClick={() => sheet(<AttributesSheet />)}><Icon n="chart" />Atributos</button>
        <Link className="btn sm" href="/evolucao/"><Icon n="step" />Evolução</Link>
      </div>
    </div>
  );
}

/** Aparência numa janela própria, para a ficha ficar curta. */
function AppearanceSheet() {
  const c = useChar();
  return (<><h2>Aparência</h2><p className="mut sm" style={{ margin: "6px 0 4px" }}>Toda prática vale igual para qualquer classe. A classe e a aparência mudam só o visual.</p><AppearancePicker cls={c.cls} /></>);
}

/** Os seis atributos, numa janela (antes ficavam numa aba "Conquistas" junto com regiões e níveis). */
function AttributesSheet() {
  return <Attributes title="Atributos" />;
}

const BODY_NAMES: [Body, string][] = [["masc", "Masculino"], ["neutro", "Neutro"], ["fem", "Feminino"]];
const SKIN_NAMES = ["Pele clara", "Pele morena clara", "Pele morena", "Pele escura"];

/** Aparência: tipo de corpo e tom de pele. Só muda o desenho, nunca a classe ou o XP. */
export function AppearancePicker({ cls }: { cls: RpgClass }) {
  const [ap, setAp] = useAppearance();
  return (
    <section className="card flat" style={{ marginTop: 14, padding: 12 }} aria-labelledby="ap-t">
      <h3 id="ap-t" style={{ fontSize: 15 }}>Aparência</h3>
      <div className="row wrap" style={{ gap: 6, marginTop: 8 }} role="group" aria-label="Corpo">
        {BODY_NAMES.map(([b, name]) => (
          <button key={b} type="button" className={`chip ${ap.body === b ? "sel" : ""}`} aria-pressed={ap.body === b} onClick={() => setAp({ ...ap, body: b })} style={{ paddingLeft: 4 }}>
            <CharSprite cls={cls} appearance={{ ...ap, body: b }} size={30} still dir="se" bust />{name}
          </button>))}
      </div>
      <div className="row wrap" style={{ gap: 8, marginTop: 10 }} role="group" aria-label="Tom de pele">
        {SKINS.map((c, i) => (
          <button key={c} type="button" className={`chip ${ap.skin === i ? "sel" : ""}`} aria-pressed={ap.skin === i} aria-label={SKIN_NAMES[i]} title={SKIN_NAMES[i]} onClick={() => setAp({ ...ap, skin: i })} style={{ padding: 0, width: 40, justifyContent: "center" }}>
            <span aria-hidden style={{ width: 20, height: 20, borderRadius: 99, background: c, boxShadow: "inset 0 -3px 0 rgba(0,0,0,.18)" }} />
          </button>))}
      </div>
      <p className="xs dim" style={{ marginTop: 8 }}>Muda só o desenho do seu personagem, neste aparelho.</p>
    </section>
  );
}

function ClassCard({ cls, sel, onPick }: { cls: RpgClass; sel: boolean; onPick: () => void }) {
  return (
    <button type="button" className={`classopt ${sel ? "sel" : ""}`} onClick={onPick} aria-pressed={sel}>
      <CharacterSprite cls={cls} size={64} still />
      <span className="tx"><b>{cls.name}</b><span>{cls.archetype}</span></span>
    </button>
  );
}

/** Escolha de classe (ou reescolha única). Mostra uma prévia antes de confirmar. */
export function ClassChoice({ repick }: { repick?: boolean }) {
  const { run, closeSheet } = useApp();
  const c = useChar();
  const options = repick ? Object.values(CLASS_BY_ID).filter(x => x.tier === 1 && x.id !== c.cls.id) : c.options;
  const [pick, setPick] = useState(options[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const sel = CLASS_BY_ID[pick];
  const confirm = async () => {
    setBusy(true);
    const ok = await run(api(repick ? "/rpg/class/repick" : "/rpg/class", { method: "POST", body: { classId: pick } }), `Agora você é ${sel.name}.`);
    setBusy(false);
    if (ok) closeSheet();
  };
  return (
    <>
      <p className="xs mut">{repick ? "Reescolha única" : c.cls.tier === 0 ? "Nível 10 de Aprendiz" : `Nível ${c.job.n} de ${c.cls.name}`}</p>
      <h2>{repick ? "Refazer a escolha" : "Escolha sua classe"}</h2>
      <p className="mut sm" style={{ margin: "6px 0 14px" }}>Toda classe pode praticar tudo e aprender a árvore inteira. Escolha pela história que combina com você. {repick ? "Esta é a única reescolha." : "A escolha é para valer, sem troca depois (só uma reescolha nos primeiros 7 dias)."}</p>
      <div className="classgrid" role="group" aria-label="Classes disponíveis">{options.map(o => <ClassCard key={o.id} cls={o} sel={o.id === pick} onPick={() => setPick(o.id)} />)}</div>
      {sel && <div className="card flat" style={{ marginTop: 14 }}>
        <div className="row" style={{ alignItems: "flex-start" }}>
          <CharacterSprite cls={sel} size={80} />
          <div style={{ flex: 1 }}><h3>{sel.name}</h3><p className="sm mut" style={{ margin: "4px 0 8px" }}>{sel.desc}</p>
            <p className="xs mut">Caminho sugerido: {sel.path.slice(0, 3).map(a => AREAS.find(x => x.id === a)?.name).join(", ")} e depois o resto.</p></div>
        </div>
      </div>}
      <button className="btn pri full" style={{ marginTop: 16 }} disabled={!sel || busy} onClick={confirm}>{busy ? "Salvando…" : `Ser ${sel?.name ?? ""}`}</button>
    </>
  );
}
