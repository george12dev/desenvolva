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

/** Tipo de corpo que a pessoa escolhe (Personagem › Aparência). Muda ombros, altura, rosto e cabelo; nunca a classe nem o jogo. */
export type Body = "masc" | "neutro" | "fem";
export const BODIES: Body[] = ["masc", "neutro", "fem"];
/** Tons de pele que a pessoa pode escolher. */
export const SKINS = ["#f2c9a0", "#dcaa7c", "#b47c52", "#7a4f35"] as const;

export interface CharLook {
  skin: string; hair: string; outfit: string; dark: string; accent: string; boots: string;
  hat: "aprendiz" | "andarilho" | "erudito" | "sentinela" | "alquimista" | "menestrel" | "guardiao";
  body?: Body; beard?: boolean;
  cape?: boolean; robe?: boolean; weapon?: string; hatColor?: string; trinket?: string;
}

/** Proporções de cada corpo. Masculino: ombros largos, pescoço, cabeça um pouco menor, cabelo curto espetado,
    olhos menores com sobrancelha. Feminino: cintura marcada, cabelo comprido, cílios. Neutro: no meio. */
interface Build { head: [number, number]; sh: number; chest: number; waist: number; arm: number; leg: number; tall: number; hair: "short" | "medium" | "long" }
const BUILD: Record<Body, Build> = {
  masc: { head: [8.4, 8.1], sh: 7.4, chest: 6.1, waist: 5.1, arm: 2.4, leg: 2.6, tall: 2, hair: "short" },
  neutro: { head: [8.7, 8.3], sh: 6.6, chest: 5.7, waist: 5, arm: 2.2, leg: 2.5, tall: 1, hair: "medium" },
  fem: { head: [9, 8.5], sh: 6, chest: 5.4, waist: 4.4, arm: 2, leg: 2.4, tall: 0, hair: "long" }
};

/** O que cada classe carrega: arma na mão direita, algo nas costas ou na mão esquerda, e a roupa. Dá silhueta própria
    a cada classe (como nos RPGs clássicos, em que se reconhece a classe de longe). As segundas classes herdam do chapéu. */
type Weapon = "sword" | "stick" | "staff" | "flask" | "rapier";
interface Kit { weapon: Weapon; back?: "pack" | "bow" | "lute"; left?: "book" | "shield"; coat?: boolean; apron?: boolean; pauldrons?: boolean; pouch?: boolean; scarf?: boolean }
const KIT: Record<CharLook["hat"], Kit> = {
  aprendiz: { weapon: "sword", pouch: true },
  andarilho: { weapon: "stick", back: "pack", scarf: true },
  erudito: { weapon: "staff", left: "book", coat: true },
  sentinela: { weapon: "sword", back: "bow" },
  alquimista: { weapon: "flask", apron: true, pouch: true },
  menestrel: { weapon: "rapier", back: "lute", scarf: true },
  guardiao: { weapon: "sword", left: "shield", pauldrons: true }
};
const WEAPON_COLOR: Record<Weapon, string> = { sword: "#c9d2e3", stick: "#8a5a3a", staff: "#7ad0e0", flask: "#7fd6a8", rapier: "#d9dee8" };
const WOOD = "#8a5a3a", METAL = "#9aa6bd", LINEN = "#e6dcc4";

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
  const B = BUILD[look.body ?? "neutro"], K = KIT[look.hat];
  const R = { skin: ramp(look.skin), hair: ramp(look.hair), outfit: ramp(look.outfit), dark: ramp(look.dark), accent: ramp(look.accent), boots: ramp(look.boots),
    hat: ramp(look.hatColor ?? look.accent), hatD: ramp(look.hatColor ? mix(look.hatColor, "#000000", 0.3) : look.dark),
    metal: ramp(look.hatColor && look.hat === "guardiao" ? mix(look.hatColor, METAL, 0.5) : METAL), wood: ramp(WOOD), linen: ramp(LINEN) };
  g.groundShadow(ox, oy, 10 + B.tall * 0.4, 3.2);
  const lean = P.lean, hy = P.bob;
  const at = (L: number, F: number, H: number) => [V.x(L, F + lean * (H / 30)), V.y(H - hy * (H > 10 ? 1 : 0))] as const;
  const C = Math.abs(V.c), Sn = Math.abs(V.s);
  /** meia-largura na tela de uma peça com largura lateral `lat` e profundidade `dep` (não some de perfil) */
  const wid = (lat: number, dep = lat * 0.7) => lat * C + dep * Sn;
  /** trapézio centrado no eixo do corpo: roupas compridas, capa, avental */
  const slab = (H1: number, w1: number, H2: number, w2: number, r: Ramp, F = 0, n: [number, number, number] = [0, 0, 1], o?: { edge?: boolean }) => {
    const [x1, y1] = at(0, F, H1), [x2, y2] = at(0, F, H2);
    g.poly([[x1 - w1, y1], [x1 + w1, y1], [x2 + w2, y2], [x2 - w2, y2]], r, n, o);
  };
  const hipH = (P.sit ? 4 : 11) + B.tall * 0.5, shH = 18.5 + B.tall + (P.sit ? -6 : 0) * 0, headH = shH + 9.5;
  const atk = (h: [number, number, number]): [number, number, number] => [h[0] + (B.sh - 6.6) * 0.5, h[1], h[2] + B.tall];

  type Item = { z: number; draw: () => void };
  const items: Item[] = [];
  // pernas e botas
  for (const side of [1, -1]) {
    const sw = P.leg * side * 2.6;
    const footF = P.sit ? 5 : sw, footH = P.sit ? 1.5 : 1.5 + Math.max(0, -P.leg * side) * (C > 0.5 ? 1.2 : 0.5);
    const hipL = side * (B.waist * 0.52);
    items.push({ z: V.z(side * 2.6, footF) - 0.5, draw: () => {
      const [hx, hy2] = at(hipL, 0, hipH), [fx, fy] = at(side * 2.8, footF, footH + 1.5);
      g.capsule(hx, hy2, fx, fy, B.leg, look.robe ? R.dark : R.outfit, undefined, B.leg * 0.92);
      const [bx, by] = at(side * 2.7, footF + 0.9, footH);
      g.capsule(bx, by - 1.6, bx, by - 0.2, 2.2, R.boots); // cano da bota
      g.ellipse(bx + V.s * 0.6, by, 2.7 + Sn * 0.9, 1.9, R.boots);
    } });
  }
  // nas costas: mochila, arco ou alaúde (atrás do corpo de frente, por cima de costas)
  const zBack = V.z(0, -4);
  if (K.back === "pack") items.push({ z: zBack, draw: () => {
    const [px, py] = at(0, -4.6, shH - 4.5);
    g.ellipse(px, py, wid(4.4, 3), 5.2, R.wood);
    g.ellipse(px, py + 2.5, wid(3.6, 2.4), 1.8, ramp(mix(WOOD, "#000000", 0.25)), { edge: false }, (_x, y) => y > py + 1.6);
    const [ax, ay] = at(4.4, -4.8, shH + 0.2), [bx2, by2] = at(-4.4, -4.8, shH + 0.2);
    g.capsule(ax, ay, bx2, by2, 1.9, ramp(look.accent)); // rolo de dormir em cima
  } });
  if (K.back === "bow") items.push({ z: zBack, draw: () => {
    const p0 = at(5.8, -4, shH + 5), p1 = at(0.5, -5.6, shH - 4), p2 = at(-5, -4, shH - 13);
    g.capsule(p0[0], p0[1], p2[0], p2[1], 0.35, ramp("#efe6cf"), { edge: false });
    g.capsule(p0[0], p0[1], p1[0], p1[1], 0.95, R.wood); g.capsule(p1[0], p1[1], p2[0], p2[1], 0.95, R.wood);
    const [qx, qy] = at(-3, -4.6, shH - 3); // aljava
    g.capsule(qx, qy + 3, qx + V.s * 1.5 + 2, qy - 5, 1.7, R.dark);
    for (const k of [0, 1.4]) g.px(qx + V.s * 1.5 + 2 + k - 0.5, qy - 6.5, "#f2f2f2");
  } });
  if (K.back === "lute") items.push({ z: zBack, draw: () => {
    const [lx, ly] = at(-2.2, -4.6, shH - 7), [nx, ny] = at(4.4, -4.6, shH + 5);
    g.capsule(lx, ly, nx, ny, 0.9, ramp(mix(WOOD, "#000000", 0.3)));
    g.ellipse(nx, ny - 0.5, 1.4, 1.6, ramp(mix(WOOD, "#000000", 0.3)));
    g.ellipse(lx, ly, wid(4, 2.4), 4.6, ramp("#c9874a"));
    if (V.c < 0.2) g.ellipse(lx, ly - 0.5, 1.2, 1.2, ramp("#3a2318"), { edge: false });
  } });
  // capa (segunda classe e mentores) atrás do corpo
  if (look.cape) items.push({ z: V.z(0, -3), draw: () => {
    const wave = P.leg * 1.2;
    const [x1, y1] = at(0, -3, shH + 0.6), [x2, y2] = at(-wave * 0.4, -3.6, P.sit ? 2 : 2.6);
    const w1 = wid(B.sh - 1.2, 3.2), w2 = wid(B.sh + 1.4, 4.6);
    g.poly([[x1 - w1, y1], [x1 + w1, y1], [x2 + w2 - wave, y2], [x2, y2 + 1], [x2 - w2 - wave, y2]], R.dark, [0, 0.1, 0.9]);
  } });
  // tronco
  items.push({ z: 0, draw: () => {
    const midH = (hipH + shH) / 2 + 0.8;
    if (look.robe) slab(shH, wid(B.chest - 0.4), 2.6, wid(B.chest + 2.2), R.outfit);
    else if (K.coat) slab(shH, wid(B.chest - 0.2), hipH - 5, wid(B.chest + 1.6), R.outfit);
    // quadril e peito (ombros largos no corpo masculino, cintura marcada no feminino)
    const [wx, wy] = at(0, 0, hipH + 1.4);
    g.ellipse(wx, wy, wid(B.waist), 2.8, look.robe ? R.outfit : R.outfit);
    const [tx, ty] = at(0, 0, midH);
    g.ellipse(tx, ty, wid(B.chest, B.chest * 0.72), (shH - hipH) / 2 + 1.4, R.outfit);
    const [s1x, s1y] = at(B.sh - 2.3, 0, shH - 1.2), [s2x, s2y] = at(-(B.sh - 2.3), 0, shH - 1.2);
    g.capsule(s1x, s1y, s2x, s2y, 2.5, R.outfit, { edge: false });
    // casaco aberto na frente
    if ((K.coat || look.robe) && V.c > 0.15) { const [cx, cy] = at(0, 4, shH - 2), [dx, dy] = at(0, 4, look.robe ? 3.5 : hipH - 4.5); g.capsule(cx, cy, dx, dy, 0.45, R.dark, { edge: false }); }
    // avental do alquimista
    if (K.apron && V.c > -0.1) slab(shH - 2, wid(3.4, 0.6), hipH - 3.5, wid(4.4, 0.8), R.linen, 4.2, [0, 0.05, 1]);
    // cinto
    const [bx, by] = at(0, 0, hipH + 0.8);
    g.ellipse(bx, by, wid(B.waist + 0.5), 1.5, R.accent, { edge: false }, (_x, y) => y > by - 0.8);
    if (K.pouch) { const [px, py] = at(-B.waist * 0.8, 1.6, hipH - 0.4); g.ellipse(px, py, 1.8, 2, R.wood); }
    if (K.weapon === "flask") { const [px, py] = at(B.waist * 0.85, 1.4, hipH - 0.2); g.ellipse(px, py, 1.5, 1.7, ramp(look.accent)); g.px(px, py - 2, "#e6dcc4"); }
    // gola, cachecol e ombreiras
    if (K.scarf) { const [nx, ny] = at(0, 0.6, shH + 0.4); g.ellipse(nx, ny, wid(4.2, 3.4), 2, R.accent); if (V.c > 0.1) { const [ex, ey] = at(-1.6, 4, shH - 1); g.capsule(ex, ey, ex - V.s, ey + 4, 0.9, R.accent); } }
    else if (V.c > 0.2) {
      const [cx, cy] = at(0, 3, shH + 0.8);
      g.poly([[cx - 2.5, cy - 0.5], [cx + 2.5, cy - 0.5], [cx, cy + 2.5]], R.dark, [0, -0.2, 1], { edge: false });
    }
    if (look.trinket && V.c > 0.2) { const [cx, cy] = at(0, 4, shH - 2.4); g.px(cx + V.s * 1.5, cy, look.trinket); }
    if (K.pauldrons) for (const side of [1, -1]) { const [px, py] = at(side * (B.sh - 1.4), 0, shH - 0.4); g.ellipse(px, py, 2.9, 2.3, R.metal); }
  } });
  // capuz caído nos ombros (sentinela)
  if (look.hat === "sentinela") items.push({ z: 0.3, draw: () => { const [nx, ny] = at(0, -0.4, shH + 0.6); g.ellipse(nx, ny, wid(B.sh - 0.6, 4), 2.6, R.dark); } });
  // pescoço (aparece no corpo masculino e neutro)
  if (B.tall > 0) items.push({ z: 0.4, draw: () => { const [ax, ay] = at(0, 0.3, shH - 0.5), [bx, by] = at(0, 0.3, shH + 2.6); g.capsule(ax, ay, bx, by, 1.9, R.skin, { edge: false }); } });
  // cabelo comprido caindo nas costas
  if (B.hair === "long" && look.hat !== "sentinela" && look.hat !== "guardiao") items.push({ z: V.z(0, -3) + 0.2, draw: () => {
    const [ax, ay] = at(0, -2.4, headH - 1), [bx, by] = at(0, -3, shH - 5);
    g.capsule(ax, ay, bx, by, 5.6, R.hair, { soft: true }, 4.2);
  } });
  // braços
  for (const side of [1, -1]) {
    const isR = side === 1;
    const hand = P.handR && isR ? atk(P.handR) : null;
    const handF = hand ? hand[1] : P.arm * side * 3, handL = hand ? hand[0] : B.sh + 0.2, handH = hand ? hand[2] : (P.sit ? 7 : 8.5 + B.tall * 0.5) + Math.abs(P.arm) * 0.8;
    const zf = V.z(side * 6, handF) + (hand ? 1 : 0);
    items.push({ z: zf, draw: () => {
      const [sx, sy] = at(side * (B.sh - 1.7), 0, shH - 0.8), [hx, hy3] = at(side * handL, handF, handH);
      g.capsule(sx, sy, hx, hy3, B.arm, R.outfit, undefined, B.arm * 0.82);
      g.ellipse(hx, hy3 + 0.5, 1.8, 1.8, R.skin);
      if (isR) drawWeapon(g, K.weapon, look.weapon ?? WEAPON_COLOR[K.weapon], R, V, hx, hy3, P);
      if (!isR && K.left === "book") {
        const k = V.s * 1.2;
        g.poly([[hx - 2.6 + k, hy3 - 3.2], [hx + 2.6 + k, hy3 - 3.2], [hx + 2.6 + k, hy3 + 2], [hx - 2.6 + k, hy3 + 2]], R.dark, [0.2, -0.2, 0.95]);
        g.poly([[hx - 1.8 + k, hy3 - 2.6], [hx + 2 + k, hy3 - 2.6], [hx + 2 + k, hy3 - 1.4], [hx - 1.8 + k, hy3 - 1.4]], ramp(look.accent), [0, 0, 1], { edge: false });
      }
    } });
  }
  // escudo no braço esquerdo: por cima quando esse lado está virado para quem olha
  if (K.left === "shield") items.push({ z: V.z(-7, 2) + 1.2, draw: () => {
    const hand = P.handR ? -1.5 : P.arm * -3;
    const [sx, sy] = at(-(B.sh + 1), hand + 1.4, 11 + B.tall);
    const w = 3.8 + Sn * 1.2;
    g.ellipse(sx, sy, w, 5.2, R.metal);
    g.ellipse(sx, sy, w - 1.4, 3.2, ramp(look.accent), { edge: false });
    g.capsule(sx, sy - 2.4, sx, sy + 2.4, 0.5, R.metal, { edge: false }); g.capsule(sx - w + 1.8, sy, sx + w - 1.8, sy, 0.5, R.metal, { edge: false });
  } });
  // cabeça (sempre por cima do tronco)
  items.push({ z: 0.6, draw: () => drawHead(g, look, B, R, V, at(0, 0.5, headH), P) });
  items.sort((a, b) => a.z - b.z).forEach(i => i.draw());
  g.outline();
  if (P.hurt) g.tint("#ff5a6e", frame % 2 ? 0.08 : 0.18);
  if (MIRRORED(dir)) g.mirror();
  return g;
}

type View = ReturnType<typeof view>;
type Rs = Record<string, Ramp>;

/** Arma na mão direita. Parada, fica em pé ao lado do corpo; no ataque, gira para frente. */
function drawWeapon(g: Grid, w: Weapon, color: string, R: Rs, V: View, hx: number, hy: number, P: Pose) {
  const ang = P.handR ? [-2.2, -0.7, 0.4, -0.9][P.swing] : w === "staff" || w === "stick" ? -1.45 : -1.2;
  const fx = Math.cos(ang) * (V.s >= 0 ? 1 : -1), fy = Math.sin(ang);
  const reach = Math.abs(V.s) * 0.8 + 0.4, push = -(1 - Math.abs(V.s)) * V.c * 3 * (P.handR ? 1 : 0);
  const end = (L: number) => [hx + fx * L * reach + push * (L / 10), hy + fy * L] as const;
  if (w === "flask") {
    const [ex, ey] = end(2.5);
    g.capsule(ex, ey - 1.2, ex, ey - 3.4, 0.7, ramp("#e6dcc4"));
    g.ellipse(ex, ey, 2.4, 2.4, ramp(color)); g.px(ex - 1, ey - 1, "#ffffff");
  } else if (w === "staff" || w === "stick") {
    const L = w === "staff" ? 13 : 14;
    const [ex, ey] = end(L), bx = hx - fx * 6 * reach, by = hy - fy * 6;
    g.capsule(bx, by, ex, ey, 0.85, R.wood);
    if (w === "staff") { g.ellipse(ex, ey - 0.6, 2.3, 2.3, ramp(color)); g.px(ex - 0.8, ey - 1.5, "#ffffff"); }
    else g.capsule(ex - 1.4 * (V.s >= 0 ? 1 : -1), ey + 0.4, ex + 0.4 * (V.s >= 0 ? 1 : -1), ey - 0.8, 1.1, R.wood);
  } else {
    const L = w === "rapier" ? 11 : 9, r = w === "rapier" ? 0.5 : 1;
    const [gx, gy] = end(1.6), [ex, ey] = end(L);
    g.capsule(hx - fx * 2 * reach, hy - fy * 2, gx, gy, 0.7, R.wood);
    g.capsule(gx, gy, ex, ey, r, ramp(color), undefined, w === "rapier" ? 0.35 : 0.55);
    const px = -fy * (V.s >= 0 ? 1 : -1), py = fx * (V.s >= 0 ? 1 : -1); // guarda, perpendicular à lâmina
    g.capsule(gx - px * 2, gy - py * 2, gx + px * 2, gy + py * 2, 0.6, ramp("#c9a24a"));
  }
  if (P.handR && P.swing === 1) { const [ex, ey] = end(10); for (let k = 0; k < 5; k++) g.px(ex - fx * (k + 2) + k * 0.3, ey - fy * (k + 2) - 2, mix("#fff6dc", color, k / 5)); }
}

function drawHead(g: Grid, look: CharLook, B: Build, R: Rs, V: View, [hx, hy]: readonly [number, number], P: Pose) {
  const [rx, ry] = B.head;
  const f = V.dirv(0, 0, 1); // para onde o rosto aponta, na tela
  const faceSeen = V.c > -0.25;
  const helmet = look.hat === "guardiao", hood = look.hat === "sentinela";
  const style = B.hair;
  const facing = (n: [number, number, number]) => n[0] * f[0] + n[2] * f[2];
  // franja irregular (mechas), um pouco diferente por estilo
  const jag = style === "short" ? [0.06, -0.08, 0.1, -0.04, 0.12, -0.06, 0.04] : style === "medium" ? [0.05, 0.2, 0.08, 0, 0.16, 0.26, 0.06] : [0.05, 0.22, 0.1, 0, 0.18, 0.28, 0.08];
  const fringe = (x: number) => jag[Math.round(x - hx + 20) % 7];
  // volume de cabelo atrás da cabeça
  if (!hood && !helmet) {
    if (style === "long") g.ellipse(hx - V.s * 1.4, hy + 2, rx + 0.6, ry + 0.8, R.hair, { soft: true });
    else if (style === "medium") g.ellipse(hx - V.s * 1.3, hy + 1.2, rx + 0.4, ry + 0.2, R.hair, { soft: true });
  }
  // cabelo curto: volume espetado em volta do alto da cabeça (pontas em dente de serra, penteadas para trás)
  if (style === "short" && !hood && !helmet) {
    const sweep = V.s >= 0 ? 1 : -1, ox2 = -V.s * 0.8;
    g.fill(hx - rx - 4, hy - ry - 4, hx + rx + 4, hy + 1, (x, y) => {
      const dx = (x - hx - ox2) / rx, dy = (y - hy) / ry;
      if (dy > -0.12) return null;
      const th = Math.atan2(dy, dx) * sweep, t = ((th / Math.PI) * 6.5 + 20) % 1;
      const lim = 1.05 + 0.24 * t * Math.min(1, (-dy - 0.12) * 3);
      const q = Math.hypot(dx, dy);
      if (q > lim) return null;
      const nl = Math.hypot(dx, dy, 0.5);
      return [dx / nl, dy / nl, 0.5 / nl];
    }, R.hair, { soft: true, edge: false });
  }
  g.ellipse(hx, hy, rx, ry, R.skin, { soft: true });
  // cabelo pela normal da esfera
  if (!hood) g.ellipse(hx, hy, rx + 0.5, ry + 0.4, helmet ? R.metal : R.hair, { edge: false, soft: true }, (x, _y, n) => {
    const fa = facing(n);
    if (helmet) return !(fa > 0.4 && n[1] > -0.42) || (fa < 0.45 && n[1] < 0.1);
    if (style === "short") {
      // curto: testa aparece, laterais acima da orelha, costeleta curta, nuca curta
      if (fa > 0.45) return n[1] < -0.3 + fringe(x);
      if (fa > 0.05) return n[1] < (fa > 0.25 ? 0.2 : 0.05);
      return n[1] < 0.42;
    }
    const hairline = -0.12 + fringe(x);
    const side = style === "medium" ? 0.18 : 0.35;
    return !(fa > 0.42 && n[1] > hairline) || (fa < 0.6 && n[1] < side);
  });
  // capuz: cobre cabelo e orelhas, abertura no rosto
  if (hood) {
    g.ellipse(hx, hy - 0.4, rx + 1.4, ry + 1.2, R.dark, undefined, (_x, _y, n) => !(facing(n) > 0.5 && n[1] > -0.5 && n[1] < 0.78));
    g.ellipse(hx, hy, rx + 0.3, ry, R.hair, { edge: false, soft: true }, (x, _y, n) => facing(n) > 0.5 && n[1] > -0.6 && n[1] < -0.3 + fringe(x) * 0.6);
  }
  if (faceSeen) {
    const masc = look.body === "masc", fem = look.body === "fem";
    for (const side of [1, -1]) {
      const v = V.dirv(side * (masc ? 0.38 : 0.4), 0.22, 0.89);
      if (v[2] < 0.3) continue;
      const ex = Math.round(hx + v[0] * rx * 0.8 - 0.5), ey = Math.round(hy + v[1] * ry);
      const brow = mix(look.hair, "#1a1020", 0.45);
      if (P.blink || P.hurt) { g.px(ex, ey + 1, "#3b2236"); g.px(ex + 1, ey + (P.hurt ? 0 : 1), "#3b2236"); if (P.hurt) g.px(ex - 1, ey + 1, "#3b2236"); continue; }
      const iris = mix(look.accent, "#2b1c33", 0.55), iris2 = mix(look.accent, "#ffffff", 0.1);
      if (fem) { // olhos grandes com cílios
        g.px(ex, ey - 1, "#2b1c33"); g.px(ex + 1, ey - 1, "#2b1c33"); g.px(ex + (side === 1 ? -1 : 2), ey - 1, "#2b1c33");
        g.px(ex, ey, "#ffffff"); g.px(ex + 1, ey, "#2b1c33");
        g.px(ex, ey + 1, iris); g.px(ex + 1, ey + 1, iris);
        g.px(ex, ey + 2, iris2); g.px(ex + 1, ey + 2, iris);
        g.px(ex + (side === 1 ? -1 : 2), ey + 3, mix(look.skin, "#ff7c8a", 0.35));
      } else { // olhos menores e sobrancelha reta (mais grossa no masculino)
        g.px(ex, ey, "#2b1c33"); g.px(ex + 1, ey, "#2b1c33");
        g.px(ex, ey + 1, "#2b1c33"); g.px(ex + 1, ey + 1, "#ffffff");
        g.px(ex, ey + 2, iris); g.px(ex + 1, ey + 2, masc ? iris : iris2);
        g.px(ex, ey - 2, brow); g.px(ex + 1, ey - 2, brow);
        if (masc) g.px(ex + (side === 1 ? -1 : 2), ey - 2, brow);
      }
    }
    if (look.beard) {
      g.ellipse(hx, hy, rx + 0.4, ry + 0.4, R.hair, { edge: false, soft: true }, (_x, _y, n) => facing(n) > -0.05 && n[1] > 0.3);
      const c = V.dirv(0, 0.9, 0.45);
      g.ellipse(hx + c[0] * rx, hy + ry * 0.92, 3.4 + Math.abs(V.s), 2.6, R.hair, { soft: true });
    }
    const m = V.dirv(0, 0.6, 0.8);
    if (m[2] > 0.25) {
      const mx = hx + m[0] * rx, my = hy + m[1] * ry;
      const mc = P.hurt ? "#7a3040" : fem ? "#b5555f" : look.beard ? mix(look.hair, "#2b1c33", 0.6) : mix(look.skin, "#4a2230", 0.5);
      g.px(mx, my, mc);
      if (look.beard) g.px(mx + (V.s >= 0 ? -1 : 1), my, mc);
    }
  }
  drawHat(g, look, R, V, hx, hy, rx, ry);
}

function drawHat(g: Grid, look: CharLook, R: Rs, V: View, hx: number, hy: number, rx: number, ry: number) {
  const band = (from: number, to: number, r: Ramp) => g.ellipse(hx, hy, rx + 0.4, ry + 0.4, r, { edge: false }, (_x, _y, n) => n[1] > from && n[1] < to);
  switch (look.hat) {
    case "aprendiz": band(-0.55, -0.36, R.hat); { const k = V.dirv(0, -0.45, -1); if (k[2] < 0 && V.c < 0.3) g.capsule(hx + k[0] * rx, hy - 4, hx + k[0] * rx - V.s * 3, hy + 2, 0.9, R.hat); } break;
    case "sentinela": break; // capuz, desenhado com a cabeça
    case "andarilho": {
      g.ellipse(hx, hy - 5.5, rx + 4.6, 3.4, R.hatD, undefined);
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
      band(-0.55, -0.36, R.hatD);
      for (const side of [1, -1]) {
        const v = V.dirv(side * 0.36, -0.52, 0.85);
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
    case "guardiao": { // elmo: crista de pluma, protetor de nariz e de bochechas
      const top = V.dirv(0, -1, 0.15), back = V.dirv(0, -0.55, -0.9);
      g.capsule(hx + top[0] * rx + V.s * 3, hy - ry - 0.5, hx + back[0] * rx - V.s * 2, hy + back[1] * ry - 1.5, 1.8, R.accent, undefined, 1.2);
      if (V.c > -0.2) {
        const nz = V.dirv(0, -0.1, 1);
        if (nz[2] > 0.4) g.capsule(hx + nz[0] * rx, hy - 3.6, hx + nz[0] * rx, hy - 0.4, 0.6, R.metal, { edge: false });
        for (const side of [1, -1]) {
          const v = V.dirv(side * 0.86, 0.15, 0.4);
          if (v[2] < 0) continue;
          g.ellipse(hx + v[0] * rx, hy + v[1] * ry + 1, 1.6, 3, R.metal);
        }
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

/** Corpo de cada mentor (combina com o nome) e barba nos mestres mais velhos. */
const MENTOR_BODY: Record<string, Body> = { lia: "fem", nina: "fem", iara: "fem", yara: "fem", cora: "fem",
  tome: "masc", rui: "masc", seneca: "masc", epicteto: "masc", marco: "masc", bento: "masc", otto: "masc", davi: "masc" };
const MENTOR_BEARD = new Set(["seneca", "epicteto", "marco", "bento", "otto"]);
/** Mentores: manto longo e capa, com o corpo e a barba de cada um. */
export const mentorLook = (m: { id?: string; look: { robe: string; hair: string; accent: string } }, hat: CharLook["hat"]): CharLook =>
  ({ skin: "#f2c9a0", hair: m.look.hair, outfit: m.look.robe, dark: mix(m.look.robe, "#000000", 0.3), accent: m.look.accent, boots: mix(m.look.robe, "#000000", 0.5), hat, robe: true, cape: true,
    body: MENTOR_BODY[m.id ?? ""] ?? "neutro", beard: MENTOR_BEARD.has(m.id ?? "") });

export { flat };
