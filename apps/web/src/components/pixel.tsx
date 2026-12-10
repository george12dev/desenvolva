"use client";
/* Pixel art original, desenhada em código: personagem chibi por classe.
   Cada peça é um retângulo numa grade de 16x16; o contorno escuro é desenhado antes, 1 pixel maior. */
import type { Monster, RpgClass } from "@desenvolva/shared";

export interface Px { x: number; y: number; w: number; h: number; c: string; o?: boolean }
const OUT = "#1b1d2b";

export function PixelArt({ parts, size = 64, label, className }: { parts: Px[]; size?: number; label?: string; className?: string }) {
  return (
    <svg className={`pixel ${className ?? ""}`} width={size} height={size} viewBox="-1 -3 18 19" shapeRendering="crispEdges" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {parts.filter(p => p.o !== false).map((p, i) => <rect key={"o" + i} x={p.x - 1} y={p.y - 1} width={p.w + 2} height={p.h + 2} fill={OUT} />)}
      {parts.map((p, i) => <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} fill={p.c} />)}
    </svg>
  );
}

const HATS: Record<RpgClass["hat"], (a: string, d: string) => Px[]> = {
  aprendiz: a => [{ x: 3, y: 3, w: 11, h: 1, c: a }],
  andarilho: (a, d) => [{ x: 5, y: -1, w: 7, h: 3, c: d }, { x: 5, y: 1, w: 7, h: 1, c: a, o: false }, { x: 1, y: 2, w: 15, h: 1, c: d }],
  erudito: (a, d) => [{ x: 4, y: 0, w: 9, h: 1, c: d }, { x: 3, y: 1, w: 11, h: 2, c: d }, { x: 2, y: 3, w: 1, h: 7, c: d }, { x: 14, y: 3, w: 1, h: 7, c: d }, { x: 8, y: -1, w: 1, h: 1, c: a }],
  sentinela: a => [{ x: 3, y: 3, w: 11, h: 1, c: a }, { x: 14, y: 3, w: 2, h: 1, c: a }, { x: 15, y: 4, w: 1, h: 2, c: a }],
  alquimista: (a, d) => [{ x: 3, y: 3, w: 11, h: 1, c: d }, { x: 4, y: 2, w: 4, h: 2, c: a }, { x: 9, y: 2, w: 4, h: 2, c: a }, { x: 5, y: 2, w: 1, h: 1, c: "#e9fbff", o: false }, { x: 10, y: 2, w: 1, h: 1, c: "#e9fbff", o: false }],
  menestrel: (a, d) => [{ x: 3, y: 0, w: 10, h: 2, c: d }, { x: 2, y: 1, w: 12, h: 2, c: d }, { x: 13, y: -1, w: 1, h: 2, c: a }, { x: 14, y: -2, w: 1, h: 2, c: a }],
  guardiao: (a, d) => [{ x: 4, y: 0, w: 9, h: 1, c: d }, { x: 3, y: 1, w: 11, h: 3, c: d }, { x: 3, y: 4, w: 1, h: 4, c: d }, { x: 13, y: 4, w: 1, h: 4, c: d }, { x: 8, y: -2, w: 1, h: 2, c: a }]
};

/** Peças do personagem chibi: cabeça grande e arredondada, corpo pequeno. A segunda classe ganha capa. */
export function characterParts(cls: RpgClass): Px[] {
  const p = cls.palette;
  const cape: Px[] = cls.tier === 2 ? [{ x: 4, y: 10, w: 9, h: 5, c: p.dark }] : [];
  return [
    ...cape,
    { x: 6, y: 13, w: 2, h: 2, c: p.boots }, { x: 9, y: 13, w: 2, h: 2, c: p.boots },
    { x: 4, y: 10, w: 1, h: 3, c: p.outfit }, { x: 12, y: 10, w: 1, h: 3, c: p.outfit },
    { x: 4, y: 13, w: 1, h: 1, c: p.skin, o: false }, { x: 12, y: 13, w: 1, h: 1, c: p.skin, o: false },
    { x: 5, y: 10, w: 7, h: 4, c: p.outfit }, { x: 5, y: 12, w: 7, h: 1, c: p.accent, o: false }, { x: 8, y: 10, w: 1, h: 2, c: p.dark, o: false },
    { x: 4, y: 2, w: 9, h: 8, c: p.skin }, { x: 3, y: 3, w: 11, h: 6, c: p.skin },
    { x: 4, y: 1, w: 9, h: 3, c: p.hair }, { x: 3, y: 2, w: 11, h: 2, c: p.hair, o: false },
    { x: 3, y: 4, w: 1, h: 3, c: p.hair, o: false }, { x: 13, y: 4, w: 1, h: 3, c: p.hair, o: false }, { x: 4, y: 4, w: 3, h: 1, c: p.hair, o: false }, { x: 11, y: 4, w: 1, h: 1, c: p.hair, o: false },
    { x: 5, y: 6, w: 2, h: 2, c: OUT, o: false }, { x: 10, y: 6, w: 2, h: 2, c: OUT, o: false },
    { x: 5, y: 6, w: 1, h: 1, c: "#e9ecff", o: false }, { x: 10, y: 6, w: 1, h: 1, c: "#e9ecff", o: false },
    { x: 4, y: 8, w: 1, h: 1, c: "#f0a0a0", o: false }, { x: 12, y: 8, w: 1, h: 1, c: "#f0a0a0", o: false },
    { x: 8, y: 8, w: 1, h: 1, c: "#b5555f", o: false },
    ...HATS[cls.hat](p.accent, p.dark)
  ];
}

export function CharacterSprite({ cls, size = 96, still }: { cls: RpgClass; size?: number; still?: boolean }) {
  return <PixelArt parts={characterParts(cls)} size={size} label={`Personagem: ${cls.name}`} className={still ? "" : "bob"} />;
}

/* ---------- monstros (padrões de pensamento) ---------- */
const FEATURES: Record<Monster["look"]["feature"], (l: Monster["look"]) => Px[]> = {
  lamp: l => [{ x: 6, y: 1, w: 5, h: 3, c: l.dark }, { x: 7, y: 0, w: 3, h: 1, c: l.dark }, { x: 5, y: 4, w: 7, h: 1, c: l.accent, o: false }],
  antennae: l => [{ x: 5, y: 1, w: 1, h: 4, c: l.dark }, { x: 11, y: 1, w: 1, h: 4, c: l.dark }, { x: 4, y: 0, w: 2, h: 2, c: l.accent }, { x: 11, y: 0, w: 2, h: 2, c: l.accent }, { x: 8, y: 6, w: 1, h: 1, c: l.accent, o: false }],
  orb: l => [{ x: 4, y: 3, w: 9, h: 2, c: l.dark }, { x: 11, y: 10, w: 4, h: 4, c: l.accent }, { x: 12, y: 11, w: 1, h: 1, c: "#ffffff", o: false }],
  script: l => [{ x: 12, y: 8, w: 3, h: 5, c: l.accent }, { x: 13, y: 9, w: 1, h: 1, c: l.dark, o: false }, { x: 13, y: 11, w: 1, h: 1, c: l.dark, o: false }],
  horns: l => [{ x: 4, y: 3, w: 2, h: 2, c: l.accent }, { x: 11, y: 3, w: 2, h: 2, c: l.accent }],
  shell: l => [{ x: 9, y: 2, w: 6, h: 6, c: l.accent }, { x: 11, y: 4, w: 2, h: 2, c: l.dark, o: false }, { x: 12, y: 4, w: 1, h: 1, c: l.accent, o: false }],
  split: l => [{ x: 8, y: 5, w: 5, h: 9, c: l.accent, o: false }, { x: 8, y: 6, w: 6, h: 6, c: l.accent, o: false }],
  finger: l => [{ x: 14, y: 6, w: 1, h: 4, c: l.accent }, { x: 13, y: 9, w: 2, h: 2, c: l.accent }, { x: 5, y: 6, w: 2, h: 1, c: l.dark, o: false }, { x: 10, y: 6, w: 2, h: 1, c: l.dark, o: false }],
  mirror: l => [{ x: 11, y: 4, w: 4, h: 7, c: "#8792ab" }, { x: 12, y: 5, w: 2, h: 5, c: l.accent, o: false }, { x: 12, y: 5, w: 1, h: 2, c: "#ffffff", o: false }]
};

export function monsterParts(m: Monster): Px[] {
  const l = m.look;
  const eyeW = l.feature === "split" ? "#15171f" : OUT;
  return [
    ...(l.feature === "shell" || l.feature === "mirror" ? FEATURES[l.feature](l) : []),
    { x: 4, y: 5, w: 9, h: 9, c: l.body }, { x: 3, y: 7, w: 11, h: 6, c: l.body }, { x: 2, y: 9, w: 13, h: 4, c: l.body },
    { x: 3, y: 13, w: 11, h: 1, c: l.dark, o: false },
    ...(l.feature === "split" ? FEATURES.split(l) : []),
    { x: 5, y: 8, w: 2, h: 2, c: "#ffffff", o: false }, { x: 10, y: 8, w: 2, h: 2, c: "#ffffff", o: false },
    { x: 6, y: 9, w: 1, h: 1, c: eyeW, o: false }, { x: 11, y: 9, w: 1, h: 1, c: l.feature === "split" ? "#2c2f3d" : eyeW, o: false },
    { x: 7, y: 11, w: 3, h: 1, c: l.dark, o: false },
    ...(l.feature !== "shell" && l.feature !== "mirror" && l.feature !== "split" ? FEATURES[l.feature](l) : [])
  ];
}

export function MonsterSprite({ m, size = 64, known = true }: { m: Monster; size?: number; known?: boolean }) {
  const parts = monsterParts(m);
  return <PixelArt parts={known ? parts : parts.map(p => ({ ...p, c: "#2a2e42" }))} size={size} label={known ? `Monstro: ${m.name}` : `Monstro ainda não encontrado: ${m.name}`} />;
}
