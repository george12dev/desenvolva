"use client";
/* Galeria da arte do jogo: cada classe e cada monstro em 8 direções e em todas as ações (folha de sprites viva).
   Ferramenta de desenvolvimento: só quem administra vê (antes ficava pública em /sobre/sprites/). */
import Link from "next/link";
import { CLASSES, MONSTERS } from "@desenvolva/shared";
import { useApp } from "@/components/app-context";
import { CharSprite, MonSprite } from "@/components/pixel";
import { BODIES, DIRS, SKINS, type Anim } from "@/lib/sprite/rig";

const CHAR_ANIMS: Anim[] = ["idle", "walk", "attack", "hurt", "sit"];
const MON_ANIMS: Anim[] = ["idle", "walk", "attack", "hurt", "die"];
const NAMES: Record<string, string> = { idle: "Parado", walk: "Andando", attack: "Atacando", hurt: "Ferido", sit: "Sentado", die: "Sumindo" };

export default function Page() {
  const { state } = useApp();
  if (!state.profile.isAdmin) return (
    <main className="auth"><div className="card stack"><h1 style={{ fontSize: 22 }}>Página não encontrada</h1><Link className="btn pri" href="/">Voltar ao início</Link></div></main>
  );
  return (
    <main style={{ padding: 20, maxWidth: 1200, margin: "0 auto" }}>
      <h1 style={{ fontSize: 26 }}>Arte do jogo</h1>
      <p className="mut sm">Pixel art original, desenhada em código. Personagens e monstros em 8 direções (5 desenhadas, 3 espelhadas) e várias ações, quadro a quadro.</p>
      <h2 className="sec-t">Corpos e tons de pele</h2>
      <p className="mut sm">Cada pessoa escolhe o corpo (masculino, neutro ou feminino) e o tom de pele em Personagem › Aparência.</p>
      <div className="gal">{BODIES.map(b => (
        <section key={b} className="card flat" style={{ padding: 12 }}>
          <h3 style={{ fontSize: 15, marginBottom: 6 }}>{b === "masc" ? "Masculino" : b === "fem" ? "Feminino" : "Neutro"}</h3>
          <div className="galrow">{CLASSES.filter(c => c.tier === 1).map(c => <CharSprite key={c.id} cls={c} appearance={{ body: b, skin: 0 }} dir="se" size={104} />)}</div>
          <div className="galrow">{SKINS.map((_, i) => <CharSprite key={i} cls={CLASSES[0]} appearance={{ body: b, skin: i }} dir="s" size={104} />)}</div>
        </section>))}</div>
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
