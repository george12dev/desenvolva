"use client";
/* Cenas 2.5D: o Campo de Treino (janela Missões) e a região da sua classe (janela Mapa).
   O seu personagem passeia e treina sozinho; mentores ficam no lugar; monstros que você já encontrou flutuam por ali. */
import { useMemo } from "react";
import { bestiary, MENTOR_BY_ID, mentorsFor } from "@desenvolva/shared";
import { mentorLook } from "@/lib/sprite/rig";
import type { Tile } from "@/lib/sprite/iso";
import { useApp } from "./app-context";
import { useChar } from "./character";
import { useGear } from "./equipment";
import { charLook } from "./pixel";
import { IsoScene, type SceneActor, type SceneDef, type SceneProp } from "./iso-scene";
import { MonsterSheet } from "./bestiary";
import { useGuide, useNpcClick } from "./guide";

export const HAT: Record<string, Parameters<typeof mentorLook>[1]> = { lia: "erudito", tome: "andarilho", rui: "sentinela", seneca: "aprendiz", epicteto: "aprendiz", marco: "guardiao",
  nina: "aprendiz", iara: "andarilho", bento: "erudito", yara: "sentinela", otto: "alquimista", cora: "menestrel", davi: "guardiao" };

function usePlayer(): SceneActor["look"] {
  const c = useChar();
  const gear = useGear();
  return useMemo(() => charLook(c.cls, gear), [c.cls, gear]);
}
const blockedBy = (props: SceneProp[]) => { const s = new Set(props.filter(p => p.kind !== "flowers").map(p => `${p.x},${p.y}`)); return (x: number, y: number) => s.has(`${x},${y}`); };

/** Campo de Treino: calçamento, bonecos de treino, cerca, placa. A Instrutora Nina e o mestre da sua classe ficam por ali. */
export function TrainingGround({ title = true }: { title?: boolean }) {
  const c = useChar();
  const { marks } = useGuide();
  const npcClick = useNpcClick();
  const look = usePlayer();
  const { training, master } = mentorsFor(c.cls);
  const def = useMemo<SceneDef>(() => {
    const props: SceneProp[] = [
      { kind: "dummy", x: 6, y: 1, accent: "#d96b6b" }, { kind: "dummy", x: 8, y: 2, accent: "#7aa2f7" },
      { kind: "fence", x: 0, y: 3 }, { kind: "fence", x: 0, y: 5 },
      { kind: "tree", x: 0, y: 0, seed: 1 }, { kind: "tree", x: 9, y: 7, seed: 2 }, { kind: "pine", x: 0, y: 7 },
      { kind: "sign", x: 2, y: 1 }, { kind: "lamp", x: 4, y: 4 }, { kind: "crate", x: 9, y: 5 }, { kind: "crate", x: 8, y: 6 },
      { kind: "bush", x: 5, y: 7, seed: 1 }, { kind: "rock", x: 9, y: 0 },
      { kind: "flowers", x: 1, y: 6, seed: 2 }, { kind: "flowers", x: 7, y: 7, seed: 5 }, { kind: "flowers", x: 3, y: 0, seed: 1 }
    ];
    const actors: SceneActor[] = [
      { id: "player", kind: "char", look, x: 5, y: 4, wander: true, trainAt: [6, 1], label: `Você: ${c.cls.name}` },
      { id: training.id, kind: "char", look: mentorLook(training, HAT[training.id] ?? "aprendiz"), x: 3, y: 2, dir: "se", label: training.name, mark: marks[training.id], onClick: () => npcClick(training.id) }
    ];
    if (master) actors.push({ id: master.id, kind: "char", look: mentorLook(master, HAT[master.id] ?? "aprendiz"), x: 2, y: 5, dir: "e", label: master.name, mark: marks[master.id], onClick: () => npcClick(master.id) });
    const tile = (x: number, y: number): Tile => (x >= 3 && x <= 8 && y >= 1 && y <= 5 ? "stone" : (x === 2 || y === 6) && x < 9 ? "path" : "grass");
    return { cols: 10, rows: 8, theme: "campo", tile, props, actors, blocked: blockedBy(props) };
  }, [look, c.cls.name, training, master, marks[training.id], master && marks[master.id]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-labelledby="campo-t">
      <h2 id="campo-t" className={title ? "sec-t" : "sr-only"} style={{ margin: "18px 0 8px" }}>Campo de Treino</h2>
      <IsoScene def={def} label={`Campo de Treino: seu personagem treina num boneco; ${training.name}${master ? ` e ${master.name}` : ""} estão por perto.`} />
    </section>
  );
}

const REGION_THEME: Record<string, SceneDef["theme"]> = { floresta: "floresta", vale: "vale", montanhas: "montanhas", jardim: "jardim", templo: "templo", horizonte: "horizonte" };

/** A região da sua classe, com o mentor dela e os monstros que você já encontrou flutuando por ali. */
export function RegionScene({ at }: { at?: string }) {
  const { state, content, sheet } = useApp();
  const c = useChar();
  const look = usePlayer();
  const { marks } = useGuide();
  const npcClick = useNpcClick();
  const want = at ?? c.cls.region;
  const region = REGION_THEME[want] ? want : "floresta";
  const name = content.regions.find(r => r.id === region)?.name ?? "Região";
  const mentor = Object.values(MENTOR_BY_ID).find(m => !m.kind && m.region === region);
  const known = useMemo(() => bestiary(state.rpg).filter(b => b.known).slice(0, 5).map(b => b.monster), [state.rpg]);
  const def = useMemo<SceneDef>(() => {
    const mountain = region === "montanhas", water = region === "jardim" || region === "templo";
    const props: SceneProp[] = [
      { kind: mountain ? "pine" : "tree", x: 0, y: 0, seed: 0 }, { kind: "pine", x: 1, y: 0 }, { kind: mountain ? "rock" : "tree", x: 9, y: 1, seed: 3 },
      { kind: "tree", x: 0, y: 6, seed: 2 }, { kind: mountain ? "pine" : "bush", x: 8, y: 7, seed: 1 }, { kind: "rock", x: 6, y: 0 }, { kind: "rock", x: 2, y: 7 },
      { kind: "bush", x: 4, y: 0, seed: 3 }, { kind: "flowers", x: 3, y: 5, seed: 4 }, { kind: "flowers", x: 7, y: 3, seed: 2 }, { kind: "sign", x: 5, y: 7 }
    ];
    const actors: SceneActor[] = [{ id: "player", kind: "char", look, x: 4, y: 4, wander: true, label: `Você: ${c.cls.name}` }];
    if (mentor) actors.push({ id: mentor.id, kind: "char", look: mentorLook(mentor, HAT[mentor.id] ?? "aprendiz"), x: 2, y: 2, dir: "se", label: mentor.name, mark: marks[mentor.id], onClick: () => npcClick(mentor.id) });
    known.forEach((m, i) => actors.push({ id: m.id, kind: "mon", look: m.look, x: 6 + (i % 3), y: 3 + Math.floor(i / 3) * 2, wander: true, label: m.name, onClick: () => sheet(<MonsterSheet id={m.id} />) }));
    const tile = (x: number, y: number): Tile => (water && x >= 7 && y >= 5 ? "water" : Math.abs(x - y) <= 0 || (x + y === 9 && x > 3) ? "path" : "grass");
    const blockedProps = blockedBy(props);
    return { cols: 10, rows: 8, theme: REGION_THEME[region], tile, props, actors, blocked: (x, y) => blockedProps(x, y) || (water && x >= 7 && y >= 5) };
  }, [look, c.cls.name, region, mentor, known, sheet, mentor && marks[mentor.id]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section aria-labelledby="regiao-t" style={{ marginBottom: 16 }}>
      <h2 id="regiao-t" className="sec-t" style={{ margin: "18px 0 4px" }}>{name}</h2>
      <p className="xs mut" style={{ margin: "0 0 8px" }}>{known.length ? "Os monstros que você já encontrou passeiam por aqui. Toque num deles para ver a carta." : "Os monstros que você encontrar no Bestiário vão aparecer passeando por aqui."}</p>
      <IsoScene def={def} label={`${name}: seu personagem passeia${mentor ? `, ${mentor.name} está por perto` : ""}${known.length ? ` e ${known.length} ${known.length === 1 ? "monstro" : "monstros"} flutuam por ali` : ""}.`} />
    </section>
  );
}

/** Cena do Mapa: onde está o NPC da conversa de agora (Campo de Treino ou a região do mentor). */
export function GuideScene() {
  const { now } = useGuide();
  const npc = now?.npc;
  if (!npc || npc.kind) return <TrainingGround />;
  return <RegionScene at={npc.region} />;
}
