"use client";
/* Pixel art original, desenhada em código: personagem chibi por classe.
   Cada peça é um retângulo numa grade de 16x16; o contorno escuro é desenhado antes, 1 pixel maior. */
import type { RpgClass } from "@desenvolva/shared";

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
