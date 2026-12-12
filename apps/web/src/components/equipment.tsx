"use client";
/* Equipamento: espaços do personagem, itens ganhos, encaixe de cartas e dicas na hora da prática. */
import { useRouter } from "next/navigation";
import { EQUIP_SLOTS, ITEMS, MENTORS, charInfo, itemVisibleFor, mentorsFor, ITEM_BY_ID, MONSTER_BY_ID, gearTips, sourceLabel, type EquipSlot, type GearContext, type Item } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "./app-context";
import type { Gear } from "./pixel";
import { CharSprite, ItemIcon, MonsterSprite } from "./pixel";
import { useState } from "react";
import { DIRS, type Anim, type Dir } from "@/lib/sprite/rig";
import { MindPlayer } from "./mind";
import { ActivitySheet, StoicSheet } from "./sheets";
import { Icon } from "./ui";

/** Cores do equipamento atual, para o visual do personagem. */
export function useGear(): Gear {
  const { state } = useApp();
  const g: Gear = {};
  for (const s of EQUIP_SLOTS) {
    const it = ITEM_BY_ID[state.rpg.equipment[s.id]];
    if (it && state.rpg.items[it.id] && !g[it.slot]) g[it.slot] = it.color;
  }
  return g;
}

/** Boneco no meio da janela, como nas janelas de equipamento dos RPGs: mostra o visual atual, gira e testa um golpe. */
function Doll() {
  const { state } = useApp();
  const gear = useGear();
  const [dir, setDir] = useState<Dir>("s");
  const [anim, setAnim] = useState<Anim>("idle");
  const cls = charInfo(state).cls;
  return (
    <div className="doll">
      <CharSprite key={anim + dir} cls={cls} gear={gear} size={150} dir={dir} anim={anim} loop={anim === "idle" || anim === "walk"} onEnd={() => setAnim("idle")} />
      <div className="row" style={{ gap: 6 }}>
        <button type="button" className="btn sm" onClick={() => setDir(DIRS[(DIRS.indexOf(dir) + 1) % 8])} aria-label="Girar o personagem">Girar</button>
        <button type="button" className="btn sm" onClick={() => setAnim(anim === "walk" ? "idle" : "walk")} aria-pressed={anim === "walk"}>Andar</button>
        <button type="button" className="btn sm" onClick={() => setAnim("attack")}>Golpe</button>
      </div>
    </div>
  );
}

/** Dicas do equipamento num momento de prática (some no RPG discreto ou sem equipamento). */
export function GearTips({ context }: { context: GearContext }) {
  const { state } = useApp();
  if (state.profile.rpgHidden) return null;
  const tips = gearTips(state.rpg, context);
  if (!tips.length) return null;
  return (
    <div className="geartips" aria-label="Dicas do seu equipamento">
      {tips.map(({ item, cards }) => (
        <div key={item.id} className="gt">
          <ItemIcon slot={item.slot} color={item.color} size={28} />
          <div><span className="xs mut">{item.name}</span><p className="sm">{item.tip}</p>
            {cards.map(c => <p key={c.monsterId} className="sm card-line"><b>{MONSTER_BY_ID[c.monsterId]?.name}:</b> “{c.response}”</p>)}</div>
        </div>
      ))}
    </div>
  );
}

function useShortcut() {
  const { sheet, closeSheet } = useApp();
  const router = useRouter();
  return (it: Item) => {
    const s = it.shortcut; if (!s) return;
    if (s.kind === "activity") sheet(<ActivitySheet id={s.id!} />);
    else if (s.kind === "mind") sheet(<MindPlayer id={s.id!} mins={5} />);
    else if (s.kind === "stoic") sheet(<StoicSheet id={s.id!} />);
    else if (s.kind === "lab") { closeSheet(); router.push("/laboratorio/"); }
    else if (s.kind === "thought") import("./bestiary").then(m => sheet(<m.ThoughtSheet />));
  };
}

export function ItemSheet({ id, slot }: { id: string; slot?: EquipSlot }) {
  const { state, content, run, closeSheet } = useApp();
  const it = ITEM_BY_ID[id];
  const owned = !!state.rpg.items[id];
  const short = useShortcut();
  const achNames = Object.fromEntries(content.achievements.map(a => [a.id, a.name]));
  const equippedAt = EQUIP_SLOTS.find(s => state.rpg.equipment[s.id] === id);
  const target = slot ?? EQUIP_SLOTS.find(s => s.slot === it.slot && !state.rpg.equipment[s.id])?.id ?? EQUIP_SLOTS.find(s => s.slot === it.slot)!.id;
  const cards = Object.keys(state.rpg.cards);
  const equip = () => run(api("/rpg/equipment", { method: "PUT", body: { slot: target, itemId: id } }), `${it.name} equipado.`).then(ok => ok && closeSheet());
  const unequip = () => run(api("/rpg/equipment", { method: "PUT", body: { slot: equippedAt!.id, itemId: null } }), `${it.name} guardado.`);
  const socket = (index: number, monsterId: string | null) => run(api("/rpg/sockets", { method: "PUT", body: { itemId: id, index, monsterId } }), monsterId ? "Carta encaixada." : "Carta retirada.");
  return (
    <>
      <div className="row" style={{ alignItems: "center", marginBottom: 8 }}>
        <span className="itembox"><ItemIcon slot={it.slot} color={it.color} size={56} locked={!owned} /></span>
        <div><p className="xs mut">{EQUIP_SLOTS.find(s => s.slot === it.slot)!.label}{it.sockets ? ` · ${it.sockets} ${it.sockets === 1 ? "encaixe" : "encaixes"}` : ""}</p><h2>{it.name}</h2></div>
      </div>
      <p className="mut">{it.desc}</p>
      <div className="note" style={{ margin: "12px 0" }}><b style={{ color: "var(--ink)" }}>Dica na hora da prática:</b> {it.tip}</div>
      {!owned ? <p className="sm"><Icon n="lock" /> Como ganhar: {sourceLabel(it.source, { achievements: achNames, regions: Object.fromEntries(content.regions.map(r => [r.id, r.name])), mentors: Object.fromEntries(MENTORS.map(m => [m.id, m.kind === "classe" ? `${m.name}, ${m.role}` : m.name])) })}.</p> : <>
        {it.sockets > 0 && <>
          <h3 style={{ fontSize: 15, margin: "14px 0 8px" }}>Encaixes</h3>
          {[0, 1].slice(0, it.sockets).map(i => {
            const cur = state.rpg.sockets[`${id}:${i}`];
            return (
              <label key={i} className="f" style={{ marginBottom: 8 }}>Encaixe {i + 1}
                <select value={cur ?? ""} onChange={e => socket(i, e.target.value || null)}>
                  <option value="">{cards.length ? "Vazio" : "Vazio (vença um monstro para ganhar cartas)"}</option>
                  {cards.map(m => <option key={m} value={m}>Carta: {MONSTER_BY_ID[m]?.name ?? m}</option>)}
                </select>
              </label>
            );
          })}
          <p className="xs dim">Com a carta encaixada, a sua resposta aparece junto com a dica deste item.</p>
        </>}
        <div className="row wrap" style={{ marginTop: 16 }}>
          {equippedAt ? <button className="btn" onClick={unequip}>Guardar</button> : <button className="btn pri" onClick={equip}>Equipar</button>}
          {it.shortcut && <button className="btn blue" onClick={() => short(it)}><Icon n="play" />{it.shortcut.label}</button>}
        </div>
      </>}
      <p className="xs dim" style={{ marginTop: 12 }}>Itens não quebram, não somem e não dão bônus de XP.</p>
    </>
  );
}

function SlotSheet({ slot }: { slot: EquipSlot }) {
  const { state, sheet } = useApp();
  const s = EQUIP_SLOTS.find(x => x.id === slot)!;
  const list = ITEMS.filter(i => i.slot === s.slot && state.rpg.items[i.id]);
  return (
    <>
      <h2>{s.label}</h2>
      <p className="mut sm" style={{ margin: "6px 0 12px" }}>Escolha um item para este espaço.</p>
      {list.length ? <div className="list">{list.map(i => (
        <button key={i.id} className="li" onClick={() => sheet(<ItemSheet id={i.id} slot={slot} />)}>
          <ItemIcon slot={i.slot} color={i.color} size={36} />
          <div className="tx"><b>{i.name}</b><span>{i.tip}</span></div>
          {state.rpg.equipment[slot] === i.id && <span className="chip sel">Equipado</span>}
        </button>
      ))}</div> : <p className="sm mut">Nenhum item para este espaço ainda. Veja abaixo, em Itens, como ganhar.</p>}
    </>
  );
}

export function EquipmentPanel() {
  const { state, sheet } = useApp();
  const master = mentorsFor(charInfo(state).cls).master?.id ?? null;
  const masters = MENTORS.filter(m => m.kind === "classe").map(m => m.id);
  const visible = ITEMS.filter(i => state.rpg.items[i.id] || itemVisibleFor(i, master, masters));
  const owned = ITEMS.filter(i => state.rpg.items[i.id]);
  const short = useShortcut();
  const shortcuts = EQUIP_SLOTS.map(s => ITEM_BY_ID[state.rpg.equipment[s.id]]).filter((i): i is Item => !!i?.shortcut);
  return (
    <>
      <div className="row between wrap" style={{ margin: "26px 0 10px", gap: 8 }}>
        <h2 className="sec-t" style={{ margin: 0 }}>Equipamento</h2>
        <span className="chip">{owned.length} de {visible.length} itens</span>
      </div>
      <div className="equipdoll">
      <Doll />
      <div className="slots">{EQUIP_SLOTS.map(s => {
        const it = ITEM_BY_ID[state.rpg.equipment[s.id]];
        // encaixes à vista: a carta encaixada pelo nome, ou um quadradinho tracejado por encaixe vazio
        const sock = it ? [0, 1].slice(0, it.sockets).map(i => state.rpg.sockets[`${it.id}:${i}`] ?? null) : [];
        const filled = sock.filter((m): m is string => !!m);
        const sockLabel = sock.length ? `, ${filled.length ? filled.map(m => `carta ${MONSTER_BY_ID[m]?.name ?? m}`).join(", ") : ""}${filled.length && sock.length > filled.length ? ", " : ""}${sock.length > filled.length ? `${sock.length - filled.length} ${sock.length - filled.length === 1 ? "encaixe vazio" : "encaixes vazios"}` : ""}` : "";
        return (
          <button key={s.id} className={`slotb ${it ? "" : "empty"}`} onClick={() => sheet(it ? <ItemSheet id={it.id} slot={s.id} /> : <SlotSheet slot={s.id} />)} aria-label={`${s.label} ${it ? `${it.name}${it.sockets ? ` [${it.sockets}]` : ""}` : "Vazio"}${sockLabel}`}>
            {it ? <ItemIcon slot={it.slot} color={it.color} size={40} /> : <span className="dim"><Icon n="plus" /></span>}
            <span className="xs mut">{s.label}</span>{" "}
            <b className="xs">{it ? `${it.name}${it.sockets ? ` [${it.sockets}]` : ""}` : "Vazio"}</b>
            {sock.length > 0 && <span className="socks" aria-hidden="true">{sock.map((m, i) => m ? <span key={i} className="sock on">{MONSTER_BY_ID[m]?.name ?? m}</span> : <span key={i} className="sock" />)}</span>}
          </button>
        );
      })}</div>
      </div>
      {shortcuts.length > 0 && <div className="row wrap" style={{ marginTop: 10, gap: 8 }}>{shortcuts.map(i => <button key={i.id} className="btn sm" onClick={() => short(i)}><Icon n="play" />{i.shortcut!.label}</button>)}</div>}
      <details className="card flat" style={{ marginTop: 12 }}>
        <summary style={{ cursor: "pointer", minHeight: 32 }}><b>Itens</b> <span className="mut sm">(todos têm origem conhecida, nada é sorteado)</span></summary>
        <div className="items">{visible.map(i => (
          <button key={i.id} className={`itemb ${state.rpg.items[i.id] ? "" : "off"}`} onClick={() => sheet(<ItemSheet id={i.id} />)}>
            <ItemIcon slot={i.slot} color={i.color} size={36} locked={!state.rpg.items[i.id]} />
            <span className="xs">{i.name}</span>
          </button>
        ))}</div>
      </details>
    </>
  );
}
