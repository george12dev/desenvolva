"use client";
/* Mochila: inventário em abas, como nos RPGs clássicos (Usáveis, Equipamento, Cartas, Diversos).
   Tudo vem do que você já registrou. Nada é sorteado, comprado ou gasto, e nada dá bônus de XP. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AREAS, EQUIP_SLOTS, ITEMS, MONSTER_BY_ID, bagDrops, bagScrolls, type Drop, type DropRecord, type RpgSkill } from "@desenvolva/shared";
import { useApp } from "./app-context";
import { DropIcon, ItemIcon, ScrollIcon } from "./pixel";
import { TabPanel, Tabs } from "./tabs";
import { ItemSheet } from "./equipment";
import { LearningCard, ThoughtSheet } from "./bestiary";
import { SkillDetail, practiceAction } from "./skill-tree";
import { Icon, fmtD } from "./ui";

type BagTab = "usaveis" | "equip" | "cartas" | "diversos";
const TABS: [BagTab, string][] = [["usaveis", "Usáveis"], ["equip", "Equip"], ["cartas", "Cartas"], ["diversos", "Diversos"]];

function ScrollSheet({ skill }: { skill: RpgSkill }) {
  const { sheet, closeSheet } = useApp();
  const router = useRouter();
  const area = AREAS.find(a => a.id === skill.area)!;
  const use = skill.practice.kind === "thought" ? () => sheet(<ThoughtSheet />) : practiceAction({ skill }, sheet, href => { closeSheet(); router.push(href); });
  return (
    <>
      <div className="row" style={{ alignItems: "center", marginBottom: 8 }}>
        <span className="itembox"><ScrollIcon color={area.color} size={56} /></span>
        <div><p className="xs mut">Usável · {area.name}</p><h2>Pergaminho: {skill.name}</h2></div>
      </div>
      <p className="mut">{skill.desc}</p>
      <div className="note" style={{ margin: "12px 0" }}><b style={{ color: "var(--ink)" }}>Hoje:</b> {skill.levels[0]}</div>
      <div className="stack">
        {use && <button className="btn pri full" onClick={use}><Icon n="play" />Usar agora</button>}
        <button className="btn full" onClick={() => sheet(<SkillDetail id={skill.id} />)}>Ver a habilidade</button>
      </div>
      <p className="xs dim" style={{ marginTop: 12 }}>Pergaminhos não acabam. Use quantas vezes quiser.</p>
    </>
  );
}

function DropSheet({ drop, records }: { drop: Drop; records: DropRecord[] }) {
  const { ACT, MP, state } = useApp();
  const m = drop.monsterId ? MONSTER_BY_ID[drop.monsterId] : null;
  const label = (r: DropRecord) => {
    if (drop.id === "folha") return MP[r.ref]?.name ?? "Mindfulness";
    if (drop.id === "pegada") return ACT[r.ref]?.name ?? "Missão";
    if (drop.id === "pagina") return state.books.find(b => b.id === r.ref)?.title ?? "Leitura";
    return "";
  };
  return (
    <>
      <div className="row" style={{ alignItems: "center", marginBottom: 8 }}>
        <span className="itembox"><DropIcon shape={drop.shape} color={drop.color} accent={m?.look.accent} size={56} /></span>
        <div><p className="xs mut">Diversos · x{records.length}</p><h2>{drop.name}</h2></div>
      </div>
      <p className="mut">{drop.desc}</p>
      <p className="sm" style={{ margin: "10px 0" }}>Cai sempre que você {drop.from}.</p>
      <h3 style={{ fontSize: 15, margin: "14px 0 6px" }}>De onde veio</h3>
      <div className="list">{records.slice(0, 30).map((r, i) => (
        <div key={i} className="li" style={{ padding: "8px 0" }}>
          <div className="tx"><b style={{ fontWeight: 400 }}>{label(r) || r.text || drop.name}</b><span>{fmtD(r.ts)}{label(r) && r.text ? ` · ${r.text}` : ""}</span></div>
        </div>
      ))}</div>
      {records.length > 30 && <p className="xs dim">E mais {records.length - 30}.</p>}
      <p className="xs dim" style={{ marginTop: 12 }}>Lembranças são só um registro do que você fez. Não somem e não dão XP.</p>
    </>
  );
}

function Grid({ children }: { children: React.ReactNode }) { return <div className="bag">{children}</div>; }
function Cell({ onClick, label, qty, children, dim }: { onClick: () => void; label: string; qty?: number | string; children: React.ReactNode; dim?: boolean }) {
  return (
    <button className={`bagc ${dim ? "off" : ""}`} onClick={onClick} aria-label={`${label}${qty != null ? `, quantidade ${qty}` : ""}`} title={label}>
      {children}{qty != null && <span className="qty" aria-hidden>{qty}</span>}
      <span className="nm" aria-hidden>{label}</span>
    </button>
  );
}

export function BagPanel() {
  const { state, sheet } = useApp();
  const [tab, setTab] = useState<BagTab>("usaveis");
  const scrolls = bagScrolls(state.rpg.skills);
  const owned = ITEMS.filter(i => state.rpg.items[i.id]);
  const equipped = new Set(EQUIP_SLOTS.map(s => state.rpg.equipment[s.id]).filter(Boolean));
  const cards = Object.entries(state.rpg.cards).map(([mid, tid]) => ({ mid, rec: state.rpg.thoughts.find(t => t.id === tid) })).filter(c => c.rec && MONSTER_BY_ID[c.mid]);
  const drops = bagDrops(state);
  const total = scrolls.length + owned.length + cards.length + drops.reduce((a, d) => a + d.qty, 0);
  return (
    <section className="card win" aria-labelledby="win-mochila">
      <div className="row between" style={{ marginBottom: 10 }}>
        <h2 id="win-mochila" className="win-t"><Icon n="bag" />Mochila</h2>
        <span className="chip">{total} {total === 1 ? "coisa guardada" : "coisas guardadas"}</span>
      </div>
      <Tabs value={tab} onChange={setTab} items={TABS} label="Abas da mochila" />
      <TabPanel key={tab} tab={tab} label={TABS.find(t => t[0] === tab)![1]}>
        {tab === "usaveis" && (scrolls.length ? <Grid>{scrolls.map(s => (
          <Cell key={s.id} label={`Pergaminho: ${s.name}`} qty="∞" onClick={() => sheet(<ScrollSheet skill={s} />)}><ScrollIcon color={AREAS.find(a => a.id === s.area)!.color} size={36} /></Cell>
        ))}</Grid> : <p className="sm mut">Vazio por enquanto. Cada habilidade que você desbloqueia na janela Habilidades vira um pergaminho aqui, para usar quando quiser.</p>)}
        {tab === "equip" && (owned.length ? <Grid>{owned.map(i => (
          <Cell key={i.id} label={i.name + (equipped.has(i.id) ? " (equipado)" : "")} onClick={() => sheet(<ItemSheet id={i.id} />)}>
            <ItemIcon slot={i.slot} color={i.color} size={36} />{equipped.has(i.id) && <span className="eq" aria-hidden>E</span>}
          </Cell>
        ))}</Grid> : <p className="sm mut">Nenhum item ainda. O primeiro chega com o seu primeiro passo.</p>)}
        {tab === "cartas" && (cards.length ? <div className="stack" style={{ gap: 8 }}>{cards.map(c => <LearningCard key={c.mid} monsterId={c.mid} rec={c.rec!} small />)}</div>
          : <p className="sm mut">Sem cartas ainda. Vença um monstro no Bestiário e a carta dele, com a sua resposta, fica guardada aqui.</p>)}
        {tab === "diversos" && (drops.length ? <Grid>{drops.map(d => {
          const m = d.drop.monsterId ? MONSTER_BY_ID[d.drop.monsterId] : null;
          return (
            <Cell key={d.drop.id} label={d.drop.name} qty={d.qty} onClick={() => sheet(<DropSheet drop={d.drop} records={d.records} />)}>
              <DropIcon shape={d.drop.shape} color={d.drop.color} accent={m?.look.accent} size={36} />
            </Cell>
          );
        })}</Grid> : <p className="sm mut">Aqui caem lembranças de tudo o que você faz: uma Folha Serena a cada mindfulness, um Fragmento de Coragem a cada experimento, a lembrança de cada monstro vencido.</p>)}
      </TabPanel>
      <p className="xs dim" style={{ marginTop: 12 }}>Nada aqui é sorteado, comprado ou gasto. Itens não dão bônus de XP.</p>
    </section>
  );
}
