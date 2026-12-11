"use client";
/* Galeria da arte do jogo: cada classe e cada monstro em 8 direções e em todas as ações (folha de sprites viva).
   Pública (fica em /sobre/), útil para revisar a arte. */
import { CLASSES, MONSTERS } from "@desenvolva/shared";
import { CharSprite, MonSprite } from "@/components/pixel";
import { DIRS, type Anim } from "@/lib/sprite/rig";

const CHAR_ANIMS: Anim[] = ["idle", "walk", "attack", "hurt", "sit"];
const MON_ANIMS: Anim[] = ["idle", "walk", "attack", "hurt", "die"];
const NAMES: Record<string, string> = { idle: "Parado", walk: "Andando", attack: "Atacando", hurt: "Ferido", sit: "Sentado", die: "Sumindo" };

export default function Page() {
  return (
    <main style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
      <h1 style={{ fontSize: 26 }}>Arte do jogo</h1>
      <p className="mut sm">Pixel art original, desenhada em código. Personagens e monstros em 8 direções (5 desenhadas, 3 espelhadas) e várias ações, quadro a quadro.</p>
      <h2 className="sec-t">Classes</h2>
      <div className="gal">{CLASSES.map(c => (
        <section key={c.id} className="card flat" style={{ padding: 12 }}>
          <h3 style={{ fontSize: 15, marginBottom: 6 }}>{c.name}</h3>
          <div className="galrow">{DIRS.map(d => <CharSprite key={d} cls={c} dir={d} anim="walk" size={104} />)}</div>
          <div className="galrow">{CHAR_ANIMS.map(a => <figure key={a}><CharSprite cls={c} dir="se" anim={a} size={104} weapon={a === "attack" ? "#e7c67e" : undefined} /><figcaption className="xs dim">{NAMES[a]}</figcaption></figure>)}</div>
        </section>))}</div>
      <h2 className="sec-t">Monstros (padrões de pensamento)</h2>
      <div className="gal">{MONSTERS.map(m => (
        <section key={m.id} className="card flat" style={{ padding: 12 }}>
          <h3 style={{ fontSize: 15, marginBottom: 6 }}>{m.name}</h3>
          <div className="galrow">{DIRS.map(d => <MonSprite key={d} m={m} dir={d} anim="idle" size={92} />)}</div>
          <div className="galrow">{MON_ANIMS.map(a => <figure key={a}><MonSprite m={m} dir="se" anim={a} size={92} /><figcaption className="xs dim">{NAMES[a]}</figcaption></figure>)}</div>
        </section>))}</div>
    </main>
  );
}
