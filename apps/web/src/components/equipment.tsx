"use client";
/* Visual ganho. Não há mais tela de equipar: cada item que você ganha (de um NPC, de um chefe, de um marco)
   veste sozinho o boneco. Em cada espaço vale o item mais novo. Itens nunca somem e não dão bônus de XP. */
import { ITEMS, ITEM_BY_ID, MENTORS, sourceLabel, type Item } from "@desenvolva/shared";
import { useApp } from "./app-context";
import type { Gear } from "./pixel";
import { ItemIcon } from "./pixel";

/** O item mais novo de cada espaço (cabeça, corpo, mão, pés, acessório). */
export function autoGear(items: Record<string, number>): Gear {
  const g: Gear = {};
  const owned = Object.entries(items).map(([id, ts]) => ({ it: ITEM_BY_ID[id], ts })).filter(x => !!x.it).sort((a, b) => b.ts - a.ts);
  for (const { it } of owned) if (!g[it.slot]) g[it.slot] = it.color;
  return g;
}

/** Cores do visual atual do personagem. */
export function useGear(): Gear {
  const { state } = useApp();
  return autoGear(state.rpg.items);
}

function ItemSheet({ it }: { it: Item }) {
  const { content } = useApp();
  const achNames = Object.fromEntries(content.achievements.map(a => [a.id, a.name]));
  return (
    <>
      <div className="row" style={{ alignItems: "center", marginBottom: 8 }}>
        <ItemIcon slot={it.slot} color={it.color} size={56} />
        <h2>{it.name}</h2>
      </div>
      <p className="mut">{it.desc}</p>
      <p className="xs mut" style={{ marginTop: 10 }}>Veio de: {sourceLabel(it.source, { achievements: achNames, regions: Object.fromEntries(content.regions.map(r => [r.id, r.name])), mentors: Object.fromEntries(MENTORS.map(m => [m.id, m.name])) })}</p>
      <p className="xs dim" style={{ marginTop: 12 }}>Já está no visual do seu personagem. Itens não somem e não dão bônus de XP.</p>
    </>
  );
}

/** Peças que você ganhou, só para ver de onde vieram. Nada para equipar. */
export function LookPanel() {
  const { state, sheet } = useApp();
  const owned = ITEMS.filter(i => state.rpg.items[i.id]).sort((a, b) => state.rpg.items[b.id] - state.rpg.items[a.id]);
  if (!owned.length) return <p className="xs mut" style={{ marginTop: 12 }}>As missões dos NPCs e os chefes vencidos deixam peças novas no seu visual.</p>;
  return (
    <div style={{ marginTop: 14 }}>
      <p className="xs mut" style={{ marginBottom: 6 }}>Peças que você ganhou ({owned.length}). Cada uma veste sozinha o personagem.</p>
      <div className="row wrap" style={{ gap: 6 }}>
        {owned.map(i => (
          <button key={i.id} type="button" className="chip" style={{ paddingLeft: 4 }} onClick={() => sheet(<ItemSheet it={i} />)}>
            <ItemIcon slot={i.slot} color={i.color} size={24} />{i.name}
          </button>
        ))}
      </div>
    </div>
  );
}
