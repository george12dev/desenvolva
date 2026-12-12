"use client";
/* Mochila › Lembranças: o que cai de cada coisa registrada.
   Tudo vem do que você já registrou. Nada é sorteado, comprado ou gasto, e nada dá bônus de XP. */
import { MONSTER_BY_ID, bagDrops, type Drop, type DropRecord } from "@desenvolva/shared";
import { useApp } from "./app-context";
import { DropIcon } from "./pixel";
import { fmtD } from "./ui";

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

/** Lembranças: o que cai de cada coisa que você faz. Itens ficam no Equipamento e cartas no Bestiário. */
export function BagPanel() {
  const { state, sheet } = useApp();
  const drops = bagDrops(state);
  return (
    <section aria-labelledby="win-mochila">
      <h2 id="win-mochila" className="sec-t" style={{ margin: "22px 0 10px" }}>Lembranças</h2>
      {drops.length ? <Grid>{drops.map(d => {
        const m = d.drop.monsterId ? MONSTER_BY_ID[d.drop.monsterId] : null;
        return (
          <Cell key={d.drop.id} label={d.drop.name} qty={d.qty} onClick={() => sheet(<DropSheet drop={d.drop} records={d.records} />)}>
            <DropIcon shape={d.drop.shape} color={d.drop.color} accent={m?.look.accent} size={36} />
          </Cell>
        );
      })}</Grid> : <p className="sm mut">Aqui caem lembranças de tudo o que você faz: uma Folha Serena a cada mindfulness, um Fragmento de Coragem a cada experimento, a lembrança de cada monstro vencido.</p>}
    </section>
  );
}
