"use client";
/* Pixel art original, desenhada em código.
   Personagens, mentores, monstros e chefes: sprites animados (lib/sprite), com sombreado suave e 8 direções.
   Ícones de itens e lembranças: retângulos numa grade de 16x16; o contorno escuro é desenhado antes, 1 pixel maior. */
import type { Monster, RpgClass } from "@desenvolva/shared";
import { drawCharacter, drawMonster, mentorLook, SKINS, type Anim, type CharLook, type Dir, type MonLook } from "@/lib/sprite/rig";
import { getAppearance, useAppearance, type Appearance } from "@/lib/appearance";
import { Sprite } from "./sprite";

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

/** Cores do equipamento por espaço (mudam o visual do personagem). */
export interface Gear { cabeca?: string; corpo?: string; mao?: string; pes?: string; acessorio?: string }
/** Escurece uma cor #rrggbb. */
const shade = (hex: string, f = 0.72) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");

/** Aparência do sprite a partir da classe, do equipamento (muda o visual) e da aparência escolhida (corpo e pele). */
export function charLook(cls: RpgClass, gear: Gear = {}, ap: Appearance = getAppearance()): CharLook {
  const p = cls.palette;
  return { ...p, skin: SKINS[ap.skin] ?? p.skin, body: ap.body, ...(gear.corpo ? { outfit: gear.corpo, dark: shade(gear.corpo) } : {}), ...(gear.pes ? { boots: gear.pes } : {}),
    hat: cls.hat, cape: cls.tier === 2, weapon: gear.mao, hatColor: gear.cabeca, trinket: gear.acessorio };
}
const lookKey = (l: object) => JSON.stringify(l);

/** Sprite animado do personagem (pixel art chibi, 8 direções, parado/andando/atacando/ferido/sentado). */
export function CharSprite({ cls, gear, look, appearance, size = 96, dir = "s", anim = "idle", still, label, weapon, bust, loop, onEnd }: { cls?: RpgClass; gear?: Gear; look?: CharLook; appearance?: Appearance; size?: number; dir?: Dir; anim?: Anim; still?: boolean; label?: string; weapon?: string; bust?: boolean; loop?: boolean; onEnd?: () => void }) {
  const [mine] = useAppearance();
  const l = look ?? { ...charLook(cls!, gear, appearance ?? mine), ...(weapon ? { weapon } : {}) };
  const small = bust ?? size < 56;
  return <Sprite id={"c" + lookKey(l)} draw={(d, a, f) => drawCharacter(l, d, a, f)} dir={dir} anim={anim} size={size} still={still} loop={loop} onEnd={onEnd}
    crop={small ? [8, 6, 28, 28] : undefined} label={label ?? (cls ? `Personagem: ${cls.name}` : undefined)} />;
}

export function CharacterSprite({ cls, size = 96, still, gear }: { cls: RpgClass; size?: number; still?: boolean; gear?: Gear }) {
  return <CharSprite cls={cls} gear={gear} size={size} still={still} dir="se" />;
}

/* ---------- ícones de itens ---------- */
const ITEM_SHAPES: Record<string, (c: string, d: string) => Px[]> = {
  cabeca: (c, d) => [{ x: 5, y: 4, w: 7, h: 5, c }, { x: 6, y: 3, w: 5, h: 1, c }, { x: 2, y: 9, w: 13, h: 2, c: d }, { x: 5, y: 8, w: 7, h: 1, c: d, o: false }],
  corpo: (c, d) => [{ x: 5, y: 3, w: 7, h: 11, c }, { x: 2, y: 4, w: 3, h: 5, c }, { x: 12, y: 4, w: 3, h: 5, c }, { x: 7, y: 3, w: 3, h: 2, c: d, o: false }, { x: 5, y: 10, w: 7, h: 1, c: d, o: false }],
  mao: (c, d) => [{ x: 7, y: 5, w: 2, h: 10, c: d }, { x: 5, y: 1, w: 6, h: 5, c }, { x: 7, y: 2, w: 2, h: 2, c: "#ffffff", o: false }],
  pes: (c, d) => [{ x: 3, y: 5, w: 4, h: 6, c }, { x: 2, y: 10, w: 6, h: 3, c: d }, { x: 10, y: 5, w: 4, h: 6, c }, { x: 9, y: 10, w: 6, h: 3, c: d }],
  acessorio: (c, d) => [{ x: 5, y: 2, w: 7, h: 1, c: d }, { x: 4, y: 3, w: 1, h: 4, c: d }, { x: 12, y: 3, w: 1, h: 4, c: d }, { x: 5, y: 7, w: 7, h: 7, c }, { x: 6, y: 8, w: 2, h: 2, c: "#ffffff", o: false }]
};
export function ItemIcon({ slot, color, size = 40, locked, label }: { slot: string; color: string; size?: number; locked?: boolean; label?: string }) {
  const parts = (ITEM_SHAPES[slot] ?? ITEM_SHAPES.acessorio)(color, shade(color));
  return <PixelArt parts={locked ? parts.map(p => ({ ...p, c: "#2a2e42" })) : parts} size={size} label={label} />;
}

/* ---------- monstros (padrões de pensamento): espíritos que flutuam ---------- */
const UNKNOWN = { body: "#2a2e42", dark: "#1d2030", accent: "#353a52" };
export function MonSprite({ m, size = 64, known = true, dir = "s", anim = "idle", still, label }: { m: Monster; size?: number; known?: boolean; dir?: Dir; anim?: Anim; still?: boolean; label?: string }) {
  const l: MonLook = known ? m.look : { ...m.look, ...UNKNOWN };
  const small = size < 48;
  return <Sprite id={"m" + lookKey(l)} draw={(d, a, f) => drawMonster(l, d, a, f)} dir={dir} anim={anim} size={size} still={still || !known}
    crop={small ? [4, 4, 36, 36] : undefined}
    label={label ?? (known ? `Monstro: ${m.name}` : `Monstro ainda não encontrado: ${m.name}`)} />;
}
export function MonsterSprite({ m, size = 64, known = true }: { m: Monster; size?: number; known?: boolean }) {
  return <MonSprite m={m} size={size} known={known} dir="sw" />;
}

/** Chefe de região: um espírito grande com chifres dourados, na cor da habilidade da região. */
export function BossSprite({ color, size = 88, label, anim = "idle", dir = "sw" }: { color: string; size?: number; label: string; anim?: Anim; dir?: Dir }) {
  const l: MonLook = { body: color, dark: shade(color, 0.62), accent: "#e7c67e", feature: "horns", scale: 1.25, crown: true };
  return <Sprite id={"b" + lookKey(l)} draw={(d, a, f) => drawMonster(l, d, a, f)} dir={dir} anim={anim} size={size} label={label || undefined}
    crop={size < 56 ? [3, 3, 49, 49] : undefined} />;
}

/* ---------- mentores ---------- */
const MENTOR_HAT: Record<string, RpgClass["hat"]> = { lia: "erudito", tome: "andarilho", rui: "sentinela", seneca: "aprendiz", epicteto: "aprendiz", marco: "guardiao",
  nina: "aprendiz", iara: "andarilho", bento: "erudito", yara: "sentinela", otto: "alquimista", cora: "menestrel", davi: "guardiao" };
/** Mentor: o mesmo corpo chibi, com manto longo e as cores de cada um. */
export function MentorSprite({ m, size = 64, anim = "idle", dir = "sw" }: { m: { id: string; name: string; look: { robe: string; hair: string; accent: string } }; size?: number; anim?: Anim; dir?: Dir }) {
  return <CharSprite look={mentorLook(m, MENTOR_HAT[m.id] ?? "aprendiz")} size={size} dir={dir} anim={anim} label={`Mentor: ${m.name}`} />;
}

/* ---------- mochila: lembranças (Diversos) e pergaminhos (Usáveis) ---------- */
const DROP_SHAPES: Record<string, (c: string, d: string, a: string) => Px[]> = {
  leaf: (c, d) => [{ x: 5, y: 3, w: 6, h: 2, c }, { x: 4, y: 5, w: 8, h: 4, c }, { x: 5, y: 9, w: 6, h: 2, c }, { x: 7, y: 11, w: 2, h: 3, c: d }, { x: 7, y: 4, w: 1, h: 7, c: d, o: false }],
  print: (c, d) => [{ x: 5, y: 6, w: 6, h: 8, c }, { x: 4, y: 8, w: 8, h: 4, c }, { x: 4, y: 3, w: 2, h: 2, c: d }, { x: 7, y: 2, w: 2, h: 2, c: d }, { x: 10, y: 3, w: 2, h: 2, c: d }],
  shard: (c, d) => [{ x: 7, y: 2, w: 2, h: 2, c }, { x: 6, y: 4, w: 4, h: 3, c }, { x: 5, y: 7, w: 6, h: 3, c }, { x: 4, y: 10, w: 8, h: 3, c: d }, { x: 7, y: 4, w: 1, h: 4, c: "#fff3c4", o: false }],
  stone: (c, d) => [{ x: 5, y: 5, w: 6, h: 1, c }, { x: 4, y: 6, w: 9, h: 6, c }, { x: 3, y: 8, w: 11, h: 3, c }, { x: 4, y: 11, w: 9, h: 1, c: d, o: false }, { x: 6, y: 7, w: 2, h: 1, c: "#e9ecff", o: false }],
  drop: c => [{ x: 7, y: 2, w: 2, h: 2, c }, { x: 6, y: 4, w: 4, h: 2, c }, { x: 5, y: 6, w: 6, h: 5, c }, { x: 6, y: 11, w: 4, h: 2, c }, { x: 6, y: 7, w: 1, h: 2, c: "#e9ecff", o: false }],
  seed: (c, d) => [{ x: 8, y: 1, w: 1, h: 3, c: "#8fc77a" }, { x: 9, y: 1, w: 2, h: 1, c: "#8fc77a", o: false }, { x: 6, y: 4, w: 5, h: 9, c }, { x: 5, y: 6, w: 7, h: 5, c }, { x: 9, y: 6, w: 1, h: 5, c: d, o: false }],
  page: (c, d) => [{ x: 4, y: 2, w: 9, h: 12, c }, { x: 5, y: 4, w: 6, h: 1, c: d, o: false }, { x: 5, y: 6, w: 7, h: 1, c: d, o: false }, { x: 5, y: 8, w: 5, h: 1, c: d, o: false }, { x: 5, y: 10, w: 7, h: 1, c: d, o: false }],
  relic: (c, d, a) => [{ x: 5, y: 4, w: 7, h: 9, c }, { x: 4, y: 6, w: 9, h: 5, c }, { x: 6, y: 6, w: 5, h: 5, c: d, o: false }, { x: 7, y: 7, w: 3, h: 3, c: a, o: false }]
};
export function DropIcon({ shape, color, accent = "#f7f1e3", size = 40, label }: { shape: string; color: string; accent?: string; size?: number; label?: string }) {
  return <PixelArt parts={(DROP_SHAPES[shape] ?? DROP_SHAPES.relic)(color, shade(color), accent)} size={size} label={label} />;
}
export function ScrollIcon({ color, size = 40, label }: { color: string; size?: number; label?: string }) {
  const parts: Px[] = [{ x: 4, y: 4, w: 9, h: 9, c: "#f2e2b8" }, { x: 2, y: 3, w: 2, h: 11, c: "#b98b5a" }, { x: 13, y: 3, w: 2, h: 11, c: "#b98b5a" },
    { x: 5, y: 6, w: 7, h: 1, c: color, o: false }, { x: 5, y: 8, w: 5, h: 1, c: "#c9b48a", o: false }, { x: 5, y: 10, w: 6, h: 1, c: "#c9b48a", o: false }];
  return <PixelArt parts={parts} size={size} label={label} />;
}
