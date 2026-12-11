/* Esqueleto ("rig") dos sprites: personagem chibi (cabeça grande, ~2,5 cabeças de altura) e monstros.
   Cada quadro é desenhado de novo a partir de uma pose (direção + ação + quadro), como numa folha de sprites:
   ações parado, andando, atacando, ferido (e, nos monstros, sumindo) em 8 direções, das quais 5 são
   desenhadas e 3 espelhadas. Arte original, só inspirada na estética 2.5D dos RPGs clássicos. */
import { flat, Grid, mix, ramp, type Ramp } from "./raster";

export const DIRS = ["s", "se", "e", "ne", "n", "nw", "w", "sw"] as const;
export type Dir = (typeof DIRS)[number];
export type Anim = "idle" | "walk" | "attack" | "hurt" | "sit" | "die";
export const FRAMES: Record<Anim, number> = { idle: 4, walk: 4, attack: 4, hurt: 2, sit: 1, die: 4 };
/** Duração de cada quadro, em ms. */
export const FRAME_MS: Record<Anim, number> = { idle: 260, walk: 150, attack: 120, hurt: 180, sit: 1000, die: 200 };
const ANGLE: Record<Dir, number> = { s: 0, se: 45, e: 90, ne: 135, n: 180, nw: 135, w: 90, sw: 45 };
const MIRRORED = (d: Dir) => d === "sw" || d === "w" || d === "nw";

export const CHAR_W = 44, CHAR_H = 52;
export const MON_W = 44, MON_H = 46;

/** Vista: converte um ponto do corpo (lateral, frente, altura) para a tela. Lateral +1 = lado direito do personagem. */
function view(dir: Dir, ox: number, oy: number) {
  const t = (ANGLE[dir] * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const ft = t * 0.72, fc = Math.cos(ft), fs = Math.sin(ft);
  return {
    c, s,
    x: (L: number, F: number) => ox - L * c + F * s,
    y: (H: number) => oy - H,
    z: (L: number, F: number) => -L * s + F * c,
    /** direção (lateral, baixo, frente) da superfície da cabeça para a tela. O rosto gira um pouco menos que o corpo
        (como nos sprites clássicos, em que a vista 3/4 ainda mostra quase o rosto todo). */
    dirv: (L: number, D: number, F: number): [number, number, number] => [-L * fc + F * fs, D, -L * fs + F * fc]
  };
}

export interface CharLook {
  skin: string; hair: string; outfit: string; dark: string; accent: string; boots: string;
  hat: "aprendiz" | "andarilho" | "erudito" | "sentinela" | "alquimista" | "menestrel" | "guardiao";
  cape?: boolean; robe?: boolean; weapon?: string; hatColor?: string; trinket?: string;
}

interface Pose { bob: number; leg: number; arm: number; lean: number; handR?: [number, number, number]; hurt: boolean; sit: boolean; blink: boolean; swing: number }
function charPose(anim: Anim, f: number): Pose {
  const base: Pose = { bob: 0, leg: 0, arm: 0, lean: 0, hurt: false, sit: false, blink: false, swing: 0 };
  switch (anim) {
    case "idle": return { ...base, bob: [0, 0, 1, 1][f % 4] * 0.6, arm: [0, 0.1, 0.15, 0.1][f % 4], blink: f === 3 };
    case "walk": { const k = [1, 0, -1, 0][f % 4]; return { ...base, leg: k, arm: -k, bob: [0, 1, 0, 1][f % 4] }; }
    case "attack": {
      // preparo (braço para trás e para cima), golpe, acompanhamento, volta
      const hands: [number, number, number][] = [[6, -2, 17], [6, 6, 13], [5, 7, 8], [6, 2, 10]];
      return { ...base, handR: hands[f % 4], lean: [-1, 1.5, 2, 0.5][f % 4], leg: [0, 0.6, 0.8, 0.2][f % 4], swing: f % 4 };
    }
    case "hurt": return { ...base, lean: f % 2 ? -1.5 : -2.5, hurt: true, arm: 0.6, bob: f % 2 ? 0 : 1 };
    case "sit": return { ...base, sit: true, bob: 6 };
    default: return base;
  }
}

/** Desenha um quadro do personagem. */
export function drawCharacter(look: CharLook, dir: Dir, anim: Anim, frame: number): Grid {
  const g = new Grid(CHAR_W, CHAR_H);
  const ox = CHAR_W / 2, oy = CHAR_H - 4;
  const P = charPose(anim, frame);
  const V = view(dir, ox, oy);
  const R = { skin: ramp(look.skin), hair: ramp(look.hair), outfit: ramp(look.outfit), dark: ramp(look.dark), accent: ramp(look.accent), boots: ramp(look.boots), hat: ramp(look.hatColor ?? look.accent), hatD: ramp(look.hatColor ? mix(look.hatColor, "#000000", 0.3) : look.dark) };
  g.groundShadow(ox, oy, 10, 3.2);
  const lean = P.lean, hy = P.bob;
  const at = (L: number, F: number, H: number) => [V.x(L, F + lean * (H / 30)), V.y(H - hy * (H > 10 ? 1 : 0))] as const;

  type Item = { z: number; draw: () => void };
  const items: Item[] = [];
  // pernas e botas
  for (const side of [1, -1]) {
    const sw = P.leg * side * 2.6;
    const hipH = P.sit ? 4 : 11, footF = P.sit ? 5 : sw, footH = P.sit ? 1.5 : 1.5 + Math.max(0, -P.leg * side) * (Math.abs(V.c) > 0.5 ? 1.2 : 0.5);
    items.push({ z: V.z(side * 2.6, footF) - 0.5, draw: () => {
      const [hx, hy2] = at(side * 2.7, 0, hipH), [fx, fy] = at(side * 2.8, footF, footH + 1.5);
      g.capsule(hx, hy2, fx, fy, 2.4, look.robe ? R.dark : R.outfit);
      const [bx, by] = at(side * 2.6, footF + 0.8, footH);
      g.ellipse(bx, by, 2.6 + Math.abs(V.s) * 0.6, 1.9, R.boots);
    } });
  }
  // capa (segunda classe) atrás do corpo
  if (look.cape) items.push({ z: V.z(0, -3), draw: () => {
    const [lx, ly] = at(5.5, -2.5, 19), [rx2, ry2] = at(-5.5, -2.5, 19), [lb, lby] = at(7.5, -3.5, P.sit ? 2 : 3), [rb, rby] = at(-7.5, -3.5, P.sit ? 2 : 3);
    const wave = P.leg * 1.2;
    g.poly([[lx, ly], [rx2, ry2], [rb - wave, rby], [(lb + rb) / 2, rby + 1], [lb - wave, lby]], R.dark, [0, 0.1, 0.9]);
  } });
  // tronco
  items.push({ z: 0, draw: () => {
    const [tx, ty] = at(0, 0, 15);
    if (look.robe) {
      const [a, ay] = at(5, 0, 19), [b, by] = at(-5, 0, 19), [c, cy] = at(-7, 0, 3), [d, dy] = at(7, 0, 3);
      g.poly([[a, ay], [b, by], [c, cy], [d, dy]], R.outfit, [0, 0, 1]);
      g.ellipse(tx, ty + 1, 5.6, 6.2, R.outfit, { edge: false });
    } else g.ellipse(tx, ty, 6.3, 6.3, R.outfit);
    // cinto
    const [bx, by] = at(0, 0, 11.5);
    g.ellipse(bx, by, 6.3, 1.4, R.accent, { edge: false }, (_x, y) => y > by - 0.8);
    if (V.c > 0.2) { // gola e botões na frente
      const [cx, cy] = at(0, 3, 19.5);
      g.poly([[cx - 2.5, cy - 0.5], [cx + 2.5, cy - 0.5], [cx, cy + 2.5]], R.dark, [0, -0.2, 1], { edge: false });
      if (look.trinket) g.px(cx + V.s * 1.5, cy + 3, look.trinket);
    }
  } });
  // braços
  for (const side of [1, -1]) {
    const isR = side === 1;
    const handF = P.handR && isR ? P.handR[1] : P.arm * side * 3, handL = P.handR && isR ? P.handR[0] : 7, handH = P.handR && isR ? P.handR[2] : (P.sit ? 7 : 8.5) + Math.abs(P.arm) * 0.8;
    const zf = V.z(side * 6, handF) + (P.handR && isR ? 1 : 0);
    items.push({ z: zf, draw: () => {
      const [sx, sy] = at(side * 5.4, 0, 18.5), [hx, hy3] = at(side * handL, handF, handH);
      g.capsule(sx, sy, hx, hy3, 2.1, R.outfit, undefined, 1.7);
      g.ellipse(hx, hy3 + 0.5, 1.7, 1.7, R.skin);
      if (isR && look.weapon) {
        // arma na mão direita: um bastão com ponteira; no golpe, gira para frente
        const ang = P.handR ? [-2.2, -0.7, 0.4, -0.9][P.swing] : -1.25;
        const fx = Math.cos(ang) * (V.s >= 0 ? 1 : -1), fy = Math.sin(ang);
        const L1 = 11, ex = hx + fx * L1 * (Math.abs(V.s) * 0.8 + 0.4) - (1 - Math.abs(V.s)) * V.c * 3 * (P.handR ? 1 : 0), ey = hy3 + fy * L1;
        const bx = hx - fx * 3, by = hy3 - fy * 3;
        g.capsule(bx, by, ex, ey, 0.8, ramp("#8a5a3a"));
        g.ellipse(ex, ey, 2.1, 2.1, ramp(look.weapon));
        if (P.handR && P.swing === 1) for (let k = 0; k < 5; k++) g.px(ex - fx * (k + 2) + k * 0.3, ey - fy * (k + 2) - 2, mix("#fff6dc", look.weapon, k / 5));
      }
    } });
  }
  // cabeça (sempre por cima do tronco)
  items.push({ z: 0.6, draw: () => drawHead(g, look, R, V, at(0, 0.5, 28), P) });
  items.sort((a, b) => a.z - b.z).forEach(i => i.draw());
  // mão da frente e chapéu largo podem cobrir a cabeça: já ficam na ordem certa pela profundidade
  g.outline();
  if (P.hurt) g.tint("#ff5a6e", frame % 2 ? 0.08 : 0.18);
  if (MIRRORED(dir)) g.mirror();
  return g;
}

type View = ReturnType<typeof view>;
function drawHead(g: Grid, look: CharLook, R: Record<string, Ramp>, V: View, [hx, hy]: readonly [number, number], P: Pose) {
  const rx = 9.2, ry = 8.6;
  const f = V.dirv(0, 0, 1); // para onde o rosto aponta, na tela
  const faceSeen = V.c > -0.25;
  const helmet = look.hat === "guardiao", hood = false;
  // cabelo atrás da cabeça (volume que passa da cabeça e cai na nuca)
  g.ellipse(hx - V.s * 1.4, hy + 1.5, rx + 0.4, ry + 0.2, R.hair, { soft: true });
  // rosto e cabelo pela normal da esfera: pele onde a superfície olha para frente e abaixo da franja
  const fringe = (x: number) => { const k = Math.round(x - hx + 20); return [0.05, 0.22, 0.1, 0, 0.18, 0.28, 0.08][k % 7]; };
  g.ellipse(hx, hy, rx, ry, R.skin, { soft: true });
  g.ellipse(hx, hy, rx + 0.5, ry + 0.4, helmet ? ramp(mix(look.hatColor ?? look.accent, "#b9c2d6", 0.65)) : R.hair, { edge: false, soft: true }, (x, _y, n) => {
    const facing = n[0] * f[0] + n[2] * f[2];
    const hairline = -0.12 + fringe(x) + (helmet ? -0.18 : 0);
    // franja até as sobrancelhas; mechas laterais emolduram o rosto até a bochecha
    return !(facing > 0.42 && n[1] > hairline) || (facing < 0.6 && n[1] < 0.35);
  });
  if (faceSeen) {
    // olhos grandes (2x4), com brilho; piscam no último quadro parado; fecham quando ferido
    for (const side of [1, -1]) {
      const v = V.dirv(side * 0.4, 0.22, 0.89);
      if (v[2] < 0.3) continue;
      const ex = Math.round(hx + v[0] * rx * 0.8 - 0.5), ey = Math.round(hy + v[1] * ry);
      if (P.blink || P.hurt) { g.px(ex, ey + 1, "#3b2236"); g.px(ex + 1, ey + (P.hurt ? 0 : 1), "#3b2236"); if (P.hurt) g.px(ex - 1, ey + 1, "#3b2236"); continue; }
      const iris = mix(look.accent, "#2b1c33", 0.5), iris2 = mix(look.accent, "#ffffff", 0.1);
      g.px(ex, ey - 1, "#2b1c33"); g.px(ex + 1, ey - 1, "#2b1c33");
      g.px(ex, ey, "#ffffff"); g.px(ex + 1, ey, "#2b1c33");
      g.px(ex, ey + 1, iris); g.px(ex + 1, ey + 1, iris);
      g.px(ex, ey + 2, iris2); g.px(ex + 1, ey + 2, iris);
      g.px(ex + (side === 1 ? -1 : 2), ey + 3, mix(look.skin, "#ff7c8a", 0.4));
    }
    const m = V.dirv(0, 0.62, 0.78);
    if (m[2] > 0.25) g.px(hx + m[0] * rx, hy + m[1] * ry, P.hurt ? "#7a3040" : "#b5555f");
  }
  drawHat(g, look, R, V, hx, hy, rx, ry);
}

function drawHat(g: Grid, look: CharLook, R: Record<string, Ramp>, V: View, hx: number, hy: number, rx: number, ry: number) {
  const band = (from: number, to: number, r: Ramp) => g.ellipse(hx, hy, rx + 0.4, ry + 0.4, r, { edge: false }, (_x, _y, n) => n[1] > from && n[1] < to);
  switch (look.hat) {
    case "aprendiz": band(-0.52, -0.34, R.hat); { const k = V.dirv(0, -0.45, -1); if (k[2] < 0) g.capsule(hx + k[0] * rx, hy - 4, hx + k[0] * rx - V.s * 3, hy + 2, 0.9, R.hat); } break;
    case "sentinela": {
      band(-0.5, -0.28, R.hat);
      const k = V.dirv(0, -0.4, -1);
      const bx = hx + k[0] * rx * 1.05;
      g.capsule(bx, hy - 3, bx - V.s * 4 - (1 - Math.abs(V.s)) * 2, hy + 6, 1.1, R.hat, undefined, 0.6);
      g.capsule(bx, hy - 3, bx - V.s * 2 + (1 - Math.abs(V.s)) * 2, hy + 7, 1.1, R.hatD, undefined, 0.6);
      break;
    }
    case "andarilho": {
      g.ellipse(hx, hy - 5.5, rx + 4.2, 3.4, R.hatD, undefined);
      g.ellipse(hx, hy - 9, 6.4, 4.6, R.hat, undefined, (_x, y) => y < hy - 5.2);
      g.ellipse(hx, hy - 6.6, 6.5, 1.2, R.accent, { edge: false }, (_x, y) => y > hy - 7.3);
      break;
    }
    case "erudito": { // barrete de estudioso: tampo achatado em losango e borla
      g.ellipse(hx, hy - 6, rx - 0.5, 3.6, R.hatD, undefined, (_x, y) => y < hy - 4);
      const t = hy - 10, w = 11, d = 3.4, k = V.s * 1.8;
      g.poly([[hx - w + k, t], [hx + k, t - d], [hx + w + k, t], [hx + k, t + d]], R.hat, [-0.2, -0.95, 0.2]);
      g.capsule(hx + w * 0.75 + k, t + 0.5, hx + w * 0.8 + k, t + 7, 0.6, R.accent);
      g.ellipse(hx + w * 0.8 + k, t + 7.5, 1.1, 1.3, R.accent);
      break;
    }
    case "alquimista": { // óculos de proteção na testa
      band(-0.52, -0.36, R.hatD);
      for (const side of [1, -1]) {
        const v = V.dirv(side * 0.36, -0.5, 0.85);
        if (v[2] < 0.15) continue;
        const cx = hx + v[0] * rx, cy = hy + v[1] * ry;
        g.ellipse(cx, cy, 2.4, 2.1, R.hat);
        g.ellipse(cx - 0.3, cy - 0.2, 1.4, 1.2, ramp("#bfe9ff"), { edge: false });
      }
      break;
    }
    case "menestrel": { // boina inclinada com pena
      g.ellipse(hx + 1.5 + V.s, hy - 6.5, rx + 1.5, 4.2, R.hat, undefined, (_x, y) => y < hy - 3.6);
      g.ellipse(hx + 1.5 + V.s, hy - 4.6, rx - 0.2, 1, R.hatD, { edge: false });
      const fx = hx - 4 + V.s * 2;
      g.capsule(fx, hy - 7, fx - 5 - V.s * 2, hy - 15, 1.6, R.accent, undefined, 0.5);
      break;
    }
    case "guardiao": { // elmo: crista no topo e protetores de bochecha
      const cr = V.dirv(0, -1, 0);
      g.capsule(hx - V.s * 4, hy - ry + 0.5, hx + V.s * 4, hy - ry - 0.5, 1.4, R.accent);
      void cr;
      if (V.c > -0.2) for (const side of [1, -1]) {
        const v = V.dirv(side * 0.86, 0.15, 0.4);
        if (v[2] < 0) continue;
        g.ellipse(hx + v[0] * rx, hy + v[1] * ry + 1, 1.6, 3, R.hat);
      }
      break;
    }
  }
}

/* ---------------- monstros: espíritos de pensamento que flutuam ---------------- */
export type Feature = "lamp" | "antennae" | "orb" | "script" | "horns" | "shell" | "split" | "finger" | "mirror" | "tag" | "sieve" | "eraser" | "thermo" | "sack";
export interface MonLook { body: string; dark: string; accent: string; feature: Feature; scale?: number; crown?: boolean }

interface MPose { float: number; lean: number; squash: number; tail: number; hurt: boolean; fade: number; arm: number }
function monPose(anim: Anim, f: number): MPose {
  const b: MPose = { float: 0, lean: 0, squash: 0, tail: 0, hurt: false, fade: 1, arm: 0 };
  switch (anim) {
    case "idle": return { ...b, float: [0, 1, 2, 1][f % 4], tail: [0, 1, 0, -1][f % 4] };
    case "walk": return { ...b, float: [1, 2, 1, 0][f % 4], lean: 1.5, tail: [1, 2, 1, 0][f % 4] * -1, arm: [1, 0, -1, 0][f % 4] };
    case "attack": return { ...b, lean: [-1.5, 3, 4.5, 1][f % 4], squash: [0.12, -0.1, -0.06, 0][f % 4], float: [2, 0, 0, 1][f % 4], arm: [-1, 2, 2, 0][f % 4] };
    case "hurt": return { ...b, lean: -2.5, hurt: true, squash: f % 2 ? 0.05 : 0.12, float: 1 };
    case "die": return { ...b, squash: [0.1, 0.25, 0.42, 0.6][f % 4], float: 0, fade: [1, 0.8, 0.5, 0.22][f % 4], hurt: f === 0 };
    default: return b;
  }
}

export function drawMonster(look: MonLook, dir: Dir, anim: Anim, frame: number): Grid {
  const S = look.scale ?? 1;
  const W = Math.round(MON_W * S), H = Math.round(MON_H * S);
  const g = new Grid(W, H);
  const ox = W / 2, oy = H - 4 * S;
  const P = monPose(anim, frame);
  const V = view(dir, ox, oy);
  const split = look.feature === "split";
  const R = { body: ramp(look.body), dark: ramp(look.dark), acc: ramp(look.accent), metal: ramp("#9aa3bb"), wood: ramp("#8a5a3a") };
  g.groundShadow(ox, oy, 8.5 * S - P.float * 0.4, 2.6 * S, anim === "die" ? 1 - frame * 0.22 : 1);
  const lift = (9 + P.float) * S;
  const bodyR = 9.5 * S * (1 + P.squash * 0.5), bodyRy = 8.6 * S * (1 - P.squash);
  const cx = V.x(0, P.lean * S), cy = V.y(lift + bodyRy);
  type Item = { z: number; draw: () => void };
  const items: Item[] = [];
  // cauda de fumaça (espírito): curva para trás e balança
  items.push({ z: -1, draw: () => {
    const tx = V.x(0, -2 * S + P.lean * S * 0.3) + P.tail * S, ty = V.y(lift - 6 * S + P.float * 0.2);
    g.capsule(cx - V.s * 1.5 * S, cy + bodyRy * 0.6, tx, ty, 4.6 * S, split ? R.dark : R.body, undefined, 1.4 * S);
    g.ellipse(tx + P.tail * 0.6, ty + 0.5, 1.6 * S, 1.6 * S, split ? R.dark : R.body);
  } });
  // bracinhos
  // bracinhos ficam atrás do corpo (só as pontas aparecem), menos o braço de perto no ataque
  for (const side of [1, -1]) items.push({ z: P.arm > 1 && V.z(side, 0) >= 0 ? 1 : -0.5, draw: () => {
    const sx = V.x(side * 7.6 * S, P.lean * S), sy = V.y(lift + bodyRy * 0.8);
    const hx = V.x(side * 10 * S, (2 + P.arm * side * 0.5 + (P.arm > 1 ? 3 : 0)) * S + P.lean * S), hy = V.y(lift + bodyRy * (0.55 + P.arm * 0.12));
    g.capsule(sx, sy, hx, hy, 1.6 * S, split && side === -1 ? R.dark : R.body, undefined, 1.3 * S);
  } });
  // corpo-cabeça
  items.push({ z: 0, draw: () => {
    if (split) {
      g.ellipse(cx, cy, bodyR, bodyRy, R.dark);
      const f = V.dirv(1, 0, 0);
      g.ellipse(cx, cy, bodyR, bodyRy, ramp(look.accent), { edge: false }, (_x, _y, n) => n[0] * f[0] + n[2] * f[2] > 0.02);
    } else g.ellipse(cx, cy, bodyR, bodyRy, R.body);
    // barriga mais clara
    const bv = V.dirv(0, 0.45, 0.9);
    if (!split && bv[2] > 0.1) g.ellipse(cx + bv[0] * bodyR * 0.8, cy + bodyRy * 0.42, 4.2 * S, 2.8 * S, ramp(mix(look.body, "#fff6dc", 0.35)), { edge: false }, (x, y) => (x - cx) ** 2 / bodyR ** 2 + (y - cy) ** 2 / bodyRy ** 2 < 0.85);
    monFace(g, look, V, cx, cy, bodyR, bodyRy, P, S);
  } });
  monFeature(look, V, items, g, R, cx, cy, bodyR, bodyRy, S, P);
  items.sort((a, b) => a.z - b.z).forEach(i => i.draw());
  if (look.crown) { // chefe: chifres dourados
    for (const side of [1, -1]) { const v = V.dirv(side * 0.55, -0.75, 0.2); g.capsule(cx + v[0] * bodyR, cy + v[1] * bodyRy, cx + v[0] * bodyR * 1.45 + side * -V.c * 2, cy - bodyRy * 1.25, 2 * S, ramp("#e7c67e"), undefined, 0.6); }
  }
  g.outline();
  if (P.hurt) g.tint("#ff5a6e", frame % 2 ? 0.08 : 0.18);
  if (anim === "die" && frame > 0) for (let k = 0; k < 6 + frame * 3; k++) { // brilhos subindo: o padrão se desfaz
    const a = k * 2.399, rr = 4 + frame * 3 + (k % 3) * 2;
    g.px(cx + Math.cos(a) * rr, cy - frame * 3 + Math.sin(a) * rr * 0.6, k % 2 ? "#fff6dc" : look.accent);
  }
  if (MIRRORED(dir)) g.mirror();
  (g as Grid & { alpha?: number }).alpha = P.fade;
  return g;
}

function monFace(g: Grid, look: MonLook, V: View, cx: number, cy: number, rx: number, ry: number, P: MPose, S: number) {
  if (V.c < -0.25) return;
  const split = look.feature === "split";
  for (const side of [1, -1]) {
    const v = V.dirv(side * 0.36, 0.0, 0.93);
    if (v[2] < 0.25) continue;
    const ex = Math.round(cx + v[0] * rx * 0.72), ey = Math.round(cy + v[1] * ry);
    const white = split && side === 1 ? "#2c2f3d" : "#ffffff", pupil = split && side === 1 ? "#f2f2f2" : "#22152b";
    if (P.hurt) { g.px(ex - 1, ey - 1, pupil); g.px(ex, ey, pupil); g.px(ex + 1, ey - 1, pupil); continue; }
    for (let yy = -1; yy <= 2; yy++) for (let xx = -1; xx <= 1; xx++) if (!(Math.abs(xx) === 1 && (yy === -1 || yy === 2))) g.px(ex + xx, ey + yy, white);
    g.px(ex + (V.s > 0.3 ? 1 : 0), ey + 1, pupil); g.px(ex + (V.s > 0.3 ? 1 : 0), ey + 2, pupil); g.px(ex - 1 + (V.s > 0.3 ? 1 : 0), ey, "#ffffff");
  }
  const m = V.dirv(0, 0.42, 0.9);
  if (m[2] > 0.25) {
    const mx = Math.round(cx + m[0] * rx * 0.75), my = Math.round(cy + m[1] * ry);
    const mc = mix(look.dark, "#22152b", 0.5);
    if (look.feature === "horns" || look.feature === "finger") { g.px(mx - 1, my + 1, mc); g.px(mx, my, mc); g.px(mx + 1, my + 1, mc); }
    else if (look.feature === "orb" || look.feature === "thermo") { g.px(mx, my, mc); g.px(mx, my + 1, mc); }
    else { g.px(mx - 1, my, mc); g.px(mx, my + 1, mc); g.px(mx + 1, my, mc); }
  }
  void S;
}

function monFeature(look: MonLook, V: View, items: { z: number; draw: () => void }[], g: Grid, R: Record<string, Ramp>, cx: number, cy: number, rx: number, ry: number, S: number, P: MPose) {
  const on = (L: number, D: number, F: number) => { const v = V.dirv(L, D, F); return [cx + v[0] * rx, cy + v[1] * ry, v[2]] as const; };
  const top = on(0, -1, 0);
  const handR = [V.x(10 * S, (2 + (P.arm > 1 ? 3 : 0)) * S + P.lean * S), V.y(9 * S + P.float * S + ry * 1.5)] as const;
  const zHandR = V.z(9, 2) + 0.5;
  switch (look.feature) {
    case "lamp": items.push({ z: 2, draw: () => { // holofote no alto da cabeça, com o facho para frente
      const [x, y] = top; g.capsule(x, y + 1, x, y - 3 * S, 1.2 * S, R.metal);
      g.ellipse(x + V.s * 1.5, y - 5 * S, 3.6 * S, 2.6 * S, R.dark);
      const l = V.dirv(0, 0.2, 1); g.ellipse(x + V.s * 1.5 + l[0] * 3 * S, y - 5 * S + 0.5, 2 * S, 1.8 * S, ramp(look.accent), { level: 3 });
    } }); break;
    case "antennae": items.push({ z: 2, draw: () => { for (const side of [1, -1]) {
      const [x, y] = on(side * 0.4, -0.9, 0.1);
      const ex = x + side * -V.c * 3 * S + V.s * 1.5, ey = y - 6 * S - P.float * 0.4;
      g.capsule(x, y, ex, ey, 0.6 * S, R.dark); g.ellipse(ex, ey, 1.8 * S, 1.8 * S, R.acc);
    } } }); break;
    case "orb": items.push({ z: 2, draw: () => { const [x, y] = on(0, -0.55, 0.3); g.ellipse(x, y - 1, rx * 0.95, 2.2 * S, R.dark, undefined, (_x, yy) => yy < y + 1.2); } },
      { z: zHandR + 1, draw: () => { const [x, y] = handR; g.ellipse(x + V.s * 2, y - 2 * S, 3.4 * S, 3.4 * S, R.acc); g.px(x + V.s * 2 - 1.5 * S, y - 3.5 * S, "#ffffff"); } }); break;
    case "script": items.push({ z: zHandR + 1, draw: () => { const [x, y] = handR;
      g.poly([[x - 2 * S, y - 6 * S], [x + 3 * S, y - 6 * S], [x + 3 * S, y + 1 * S], [x - 2 * S, y + 1 * S]], R.acc, [0, 0, 1]);
      for (let k = 0; k < 3; k++) g.capsule(x - 1 * S, y - (4.5 - k * 1.8) * S, x + 2 * S, y - (4.5 - k * 1.8) * S, 0.35, R.dark, { edge: false });
      g.capsule(x - 2.6 * S, y - 6.5 * S, x + 3.6 * S, y - 6.5 * S, 0.9 * S, R.dark);
    } }); break;
    case "horns": items.push({ z: 2, draw: () => { for (const side of [1, -1]) {
      const [x, y, z] = on(side * 0.5, -0.8, 0.25); if (z < -0.6) continue;
      g.capsule(x, y + 1, x + side * -V.c * 2.5 * S + V.s, y - 4.5 * S, 1.8 * S, R.acc, undefined, 0.5);
      const [bx, by] = on(side * 0.36, -0.28, 0.9); if (V.c > -0.25) g.capsule(bx - side * -V.c * 1.6, by - 1, bx + side * -V.c * 1.6, by + 0.6, 0.5, R.dark, { edge: false });
    } } }); break;
    case "shell": items.push({ z: V.z(0, -1) * 3 - 0.5, draw: () => { // concha em espiral nas costas
      const [x, y] = on(0, 0.1, -0.9); const sx = V.x(0, -6 * S + P.lean * S), sy = y - 1;
      g.ellipse(Math.abs(V.s) > 0.3 ? sx : x, sy, 6.5 * S, 6 * S, R.acc);
      g.ellipse(Math.abs(V.s) > 0.3 ? sx : x, sy, 3.6 * S, 3.3 * S, R.dark, { edge: false }, (xx, yy) => ((xx - sx) ** 2 + (yy - sy) ** 2) > 2.2 * S * S);
      g.ellipse(Math.abs(V.s) > 0.3 ? sx : x, sy, 1.6 * S, 1.6 * S, R.acc, { edge: false });
    } }); break;
    case "split": break;
    case "finger": items.push({ z: zHandR + 1, draw: () => { const [x, y] = handR; // dedo em riste
      g.capsule(x, y, x + V.s * 1, y - 7 * S, 1.3 * S, R.acc, undefined, 1);
      g.ellipse(x, y, 2.2 * S, 2 * S, R.acc);
      if (V.c > -0.25) for (const side of [1, -1]) { const [bx, by] = on(side * 0.36, -0.3, 0.9); g.capsule(bx - 1.5, by - (side * -V.c > 0 ? 1 : 0), bx + 1.5, by - (side * -V.c > 0 ? 0 : 1), 0.5, R.dark, { edge: false }); }
    } }); break;
    case "mirror": items.push({ z: zHandR + 1, draw: () => { const [x, y] = handR;
      g.capsule(x, y + 1, x, y - 3 * S, 0.8 * S, R.metal);
      g.ellipse(x + V.s, y - 6.5 * S, 3.2 * S, 4 * S, R.metal); g.ellipse(x + V.s, y - 6.5 * S, 2.1 * S, 2.9 * S, R.acc, { level: 3 });
      g.px(x + V.s - 1, y - 8 * S, "#ffffff");
    } }); break;
    case "tag": items.push({ z: 2, draw: () => { const [x, y] = on(0.55, -0.7, 0.4); // etiqueta pendurada
      const tx = x + 5 * S, ty = y + 2 * S;
      g.capsule(x, y, tx, ty - 2 * S, 0.4, R.dark, { edge: false });
      g.poly([[tx - 2 * S, ty - 3 * S], [tx + 3 * S, ty - 3 * S], [tx + 3 * S, ty + 2.5 * S], [tx - 2 * S, ty + 2.5 * S], [tx - 3.5 * S, ty - 0.2 * S]], R.acc, [0.2, -0.3, 0.9]);
      g.px(tx - 1.5 * S, ty - 0.3, mix(look.accent, "#22152b", 0.6)); g.capsule(tx, ty + 0.5, tx + 2 * S, ty + 0.5, 0.3, ramp("#ffffff"), { edge: false });
    } }); break;
    case "sieve": items.push({ z: 2, draw: () => { const [x, y] = top; // peneira como chapéu, com furinhos
      g.ellipse(x, y + 1.5 * S, rx * 0.9, 4.2 * S, R.metal, undefined, (_x, yy) => yy < y + 2.2 * S);
      g.capsule(x - rx * 0.95, y + 2 * S, x + rx * 0.95, y + 2 * S, 0.9 * S, R.dark);
      for (let k = -2; k <= 2; k++) g.px(x + k * 2.6 * S + V.s, y - 0.5 * S + Math.abs(k) * 0.6, mix("#9aa3bb", "#22152b", 0.65));
      g.capsule(x + rx * 0.9, y + 2 * S, x + rx * 0.9 + 4 * S, y + 1 * S, 0.8 * S, R.dark);
    } }); break;
    case "eraser": items.push({ z: 2, draw: () => { const [x, y] = top; // borracha no alto
      g.poly([[x - 4 * S, y - 4.5 * S], [x + 4 * S, y - 4.5 * S], [x + 4.6 * S, y + 1 * S], [x - 4.6 * S, y + 1 * S]], R.acc, [-0.2, -0.6, 0.75]);
      g.poly([[x - 4.3 * S, y - 1.4 * S], [x + 4.3 * S, y - 1.4 * S], [x + 4.6 * S, y + 1 * S], [x - 4.6 * S, y + 1 * S]], R.dark, [-0.1, 0, 1], { edge: false });
    } }); break;
    case "thermo": items.push({ z: 2, draw: () => { const [x, y] = top; // termômetro na cabeça
      g.capsule(x, y + 1, x, y - 8 * S, 1.6 * S, ramp("#e9ecf5"));
      g.capsule(x, y + 0.5, x, y - 3 * S - P.float, 0.7 * S, R.acc, { edge: false });
      g.ellipse(x, y + 1, 2.4 * S, 2.2 * S, R.acc);
    } }); break;
    case "sack": items.push({ z: V.z(0, -1) * 3 - 0.5, draw: () => { // saco pesado nas costas
      const sx = V.x(-1 * S, -6.5 * S + P.lean * S), sy = cy - 2 * S;
      g.ellipse(sx, sy, 6.8 * S, 7.5 * S, R.acc);
      g.capsule(sx - 2 * S, sy - 7 * S, sx + 2 * S, sy - 7.5 * S, 1.1 * S, R.dark);
      g.capsule(sx, sy - 7 * S, cx + V.s * 2, cy - ry * 0.3, 0.6 * S, R.dark, { edge: false });
    } }); break;
  }
}

/** Personagem mais alto e sério para mentores: manto longo. */
export const mentorLook = (m: { look: { robe: string; hair: string; accent: string } }, hat: CharLook["hat"]): CharLook =>
  ({ skin: "#f2c9a0", hair: m.look.hair, outfit: m.look.robe, dark: mix(m.look.robe, "#000000", 0.3), accent: m.look.accent, boots: mix(m.look.robe, "#000000", 0.5), hat, robe: true, cape: true });

export { flat };
