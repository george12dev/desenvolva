/* Cenário isométrico 2:1 em pixel art (o "palco" 2.5D onde os sprites andam): ladrilhos de chão,
   bordas do terreno com espessura (diorama), árvores, bonecos de treino, cercas, pedras e flores.
   Tudo original e desenhado em código. Linhas 2:1 (2 pixels na horizontal para 1 na vertical). */
import { Grid, mix, ramp } from "./raster";

export const TW = 32, TH = 16;
export type Tile = "grass" | "path" | "stone" | "sand" | "water";
export type PropKind = "tree" | "pine" | "dummy" | "rock" | "fence" | "sign" | "flowers" | "bush" | "lamp" | "crate";

const hash = (x: number, y: number, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const hx = (h: string): [number, number, number] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];

export interface Theme { grass: [string, string, string]; path: [string, string, string]; stone: [string, string, string]; side: [string, string]; water: [string, string] }
export const THEMES: Record<string, Theme> = {
  campo: { grass: ["#5f9e4f", "#6fb05a", "#4f8a44"], path: ["#c9a46e", "#b8925c", "#d8b884"], stone: ["#a7a3b4", "#918da0", "#bdb9c8"], side: ["#7a5638", "#5e4029"], water: ["#4f8fc9", "#7fb6e3"] },
  floresta: { grass: ["#4c8a4a", "#5a9a52", "#3f7a40"], path: ["#a88a5e", "#957a50", "#b99a6c"], stone: ["#8f9aa0", "#7d878d", "#a5afb4"], side: ["#6a4a30", "#4f3622"], water: ["#3f7fb0", "#6aa6d6"] },
  vale: { grass: ["#7aa857", "#8ab865", "#689548"], path: ["#d1b27a", "#bf9e66", "#dfc392"], stone: ["#b0aaa0", "#9c968c", "#c4beb4"], side: ["#82603e", "#664a2e"], water: ["#4d95cf", "#80bde9"] },
  montanhas: { grass: ["#7f9a6a", "#8eaa78", "#6e875c"], path: ["#b9b0a4", "#a69d91", "#cbc2b6"], stone: ["#9a98a8", "#86849a", "#b0aebe"], side: ["#6c6478", "#544c60"], water: ["#5a8fc0", "#8bb8e0"] },
  jardim: { grass: ["#6aa86a", "#7bba78", "#589458"], path: ["#e0c69a", "#cdb084", "#ecd6ae"], stone: ["#c2b8c8", "#aea4b6", "#d4cad8"], side: ["#8a6446", "#6c4c34"], water: ["#5aa0d8", "#8ccaf0"] },
  templo: { grass: ["#6f9a72", "#7eaa80", "#5e8962"], path: ["#d7cfbf", "#c4bcab", "#e6dfd1"], stone: ["#b8b2c6", "#a49eb4", "#ccc6d8"], side: ["#6e6a84", "#56526c"], water: ["#4f8fc9", "#7fb6e3"] },
  horizonte: { grass: ["#86a860", "#96b86e", "#759650"], path: ["#e2c18a", "#cfae76", "#eed29e"], stone: ["#c0b0a8", "#ac9c94", "#d2c2ba"], side: ["#8c6040", "#6e4a30"], water: ["#5a9ad8", "#8cc4f0"] }
};

/** Pinta um ladrilho (losango 32x16) num buffer RGBA, na posição (px, py) = canto de cima à esquerda da caixa. */
export function paintTile(buf: Uint8ClampedArray, W: number, H: number, px: number, py: number, t: Tile, th: Theme, tx: number, ty: number) {
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const dx = Math.abs(x + 0.5 - TW / 2) / (TW / 2), dy = Math.abs(y + 0.5 - TH / 2) / (TH / 2);
    if (dx + dy > 1) continue;
    const X = px + x, Y = py + y;
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    const n = hash(tx * 64 + x, ty * 64 + y, 7);
    let c: string;
    if (t === "grass") c = n < 0.12 ? th.grass[2] : n > 0.9 ? th.grass[1] : th.grass[0];
    else if (t === "path") c = n < 0.15 ? th.path[1] : n > 0.92 ? th.path[2] : th.path[0];
    else if (t === "sand") c = n < 0.2 ? mix(th.path[0], "#ffffff", 0.15) : th.path[2];
    else if (t === "water") c = (x + y * 2 + tx * 3) % 11 === 0 ? th.water[1] : th.water[0];
    else {
      // pedras do calçamento: blocos 2:1 com junta escura e luz no alto
      const gx = Math.floor((x + (Math.floor(y / 4) % 2) * 4) / 8), gy = Math.floor(y / 4);
      const joint = (x + (Math.floor(y / 4) % 2) * 4) % 8 === 0 || y % 4 === 0;
      const v = hash(tx * 9 + gx, ty * 9 + gy, 3);
      c = joint ? th.stone[1] : v < 0.33 ? th.stone[0] : v < 0.66 ? th.stone[2] : mix(th.stone[0], th.stone[2], 0.5);
    }
    // borda de cima mais clara, de baixo mais escura: o ladrilho "assenta" no chão
    if (dx + dy > 0.9) c = y < TH / 2 ? mix(c, "#ffffff", 0.08) : mix(c, "#000000", 0.12);
    const [r, g, b] = hx(c), i = (Y * W + X) * 4;
    buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
  }
}

/** Espessura do terreno nas duas bordas de baixo (efeito de diorama). */
export function paintSides(buf: Uint8ClampedArray, W: number, H: number, ox: number, oy: number, cols: number, rows: number, th: Theme, depth = 12) {
  const put = (X: number, Y: number, c: string) => { if (X < 0 || Y < 0 || X >= W || Y >= H) return; const i = (Y * W + X) * 4; if (buf[i + 3]) return; const [r, g, b] = hx(c); buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255; };
  // borda esquerda-baixo (linha y = rows): do canto esquerdo ao de baixo
  const left = [ox - rows * (TW / 2), oy + rows * (TH / 2)], bottom = [ox + (cols - rows) * (TW / 2), oy + (cols + rows) * (TH / 2)], right = [ox + cols * (TW / 2), oy + cols * (TH / 2)];
  for (let x = Math.floor(left[0]); x < bottom[0]; x++) {
    const yTop = left[1] + (x - left[0]) / 2;
    for (let d = 0; d < depth; d++) put(x, Math.floor(yTop + d), d < 2 ? th.grass[2] : d % 5 === 0 && hash(x, d) > 0.6 ? mix(th.side[0], "#000000", 0.2) : th.side[0]);
  }
  for (let x = Math.floor(bottom[0]); x < right[0]; x++) {
    const yTop = bottom[1] - (x - bottom[0]) / 2;
    for (let d = 0; d < depth; d++) put(x, Math.floor(yTop + d), d < 2 ? mix(th.grass[2], "#000000", 0.2) : d % 5 === 0 && hash(x, d) > 0.6 ? mix(th.side[1], "#000000", 0.2) : th.side[1]);
  }
}

/** Objeto do cenário como sprite (pé no ponto de base `foot`). */
export function drawProp(kind: PropKind, seed = 0, accent = "#d96b6b"): { g: Grid; foot: [number, number] } {
  const R = { leaf: ramp(["#4f9a4a", "#5aa652", "#478f45", "#6aad5a"][seed % 4]), pine: ramp("#3f7f55"), trunk: ramp("#8a5a3a"), straw: ramp("#d9b46a"), stone: ramp("#a3a0b2"), wood: ramp("#a06a42"), acc: ramp(accent), metal: ramp("#9aa3bb") };
  switch (kind) {
    case "tree": {
      const g = new Grid(36, 52); const fx = 18, fy = 48;
      g.groundShadow(fx + 2, fy - 1, 13, 4.5);
      g.capsule(fx, fy - 1, fx, fy - 18, 2.6, R.trunk, undefined, 2);
      g.ellipse(fx - 6, fy - 22, 8, 7, R.leaf); g.ellipse(fx + 6, fy - 23, 8, 7, R.leaf);
      g.ellipse(fx, fy - 31, 10, 9, R.leaf);
      g.outline(); return { g, foot: [fx, fy] };
    }
    case "pine": {
      const g = new Grid(30, 56); const fx = 15, fy = 52;
      g.groundShadow(fx + 2, fy - 1, 10, 3.6);
      g.capsule(fx, fy - 1, fx, fy - 10, 2, R.trunk);
      for (let k = 0; k < 4; k++) { const y = fy - 12 - k * 8, w = 12 - k * 2.6; g.poly([[fx - w, y], [fx + w, y], [fx, y - 14]], R.pine, [-0.4, -0.4, 0.8]); }
      g.outline(); return { g, foot: [fx, fy] };
    }
    case "bush": {
      const g = new Grid(26, 20); const fx = 13, fy = 17;
      g.groundShadow(fx + 1, fy - 1, 10, 3);
      g.ellipse(fx - 4, fy - 5, 6, 5, R.leaf); g.ellipse(fx + 4, fy - 5, 6, 5, R.leaf); g.ellipse(fx, fy - 8, 6, 5, R.leaf);
      if (seed % 2) for (let k = 0; k < 4; k++) g.px(fx - 6 + k * 4, fy - 6 - (k % 2) * 3, "#f2a7c3");
      g.outline(); return { g, foot: [fx, fy] };
    }
    case "dummy": { // boneco de treino: poste, braços de madeira e cabeça de palha com alvo
      const g = new Grid(28, 44); const fx = 14, fy = 40;
      g.groundShadow(fx + 1, fy - 1, 8, 2.8);
      g.capsule(fx, fy - 1, fx, fy - 26, 1.8, R.wood);
      g.capsule(fx - 9, fy - 20, fx + 9, fy - 20, 1.4, R.wood);
      g.ellipse(fx, fy - 15, 5.2, 6.5, R.straw);
      g.ellipse(fx, fy - 29, 5, 5, R.straw);
      g.ellipse(fx, fy - 15, 2.6, 2.6, R.acc, { edge: false }); g.px(fx, fy - 15, "#fff6dc");
      g.outline(); return { g, foot: [fx, fy] };
    }
    case "rock": {
      const g = new Grid(20, 14); const fx = 10, fy = 11;
      g.groundShadow(fx + 1, fy, 8, 2.5);
      g.ellipse(fx - 1, fy - 3, 6.5, 4.5, R.stone); g.ellipse(fx + 4, fy - 2, 3.5, 3, R.stone);
      g.outline(); return { g, foot: [fx, fy] };
    }
    case "fence": { // cerca na diagonal da grade (linha 2:1)
      const g = new Grid(36, 26); const fx = 18, fy = 20;
      for (const k of [-1, 0, 1]) g.capsule(fx + k * 12, fy + k * -6, fx + k * 12, fy + k * -6 - 12, 1.4, R.wood);
      g.capsule(fx - 13, fy + 6.5 - 9, fx + 13, fy - 6.5 - 9, 1, R.wood);
      g.capsule(fx - 13, fy + 6.5 - 4, fx + 13, fy - 6.5 - 4, 1, R.wood);
      g.outline(); return { g, foot: [fx, fy] };
    }
    case "sign": {
      const g = new Grid(24, 34); const fx = 12, fy = 30;
      g.groundShadow(fx + 1, fy - 1, 6, 2);
      g.capsule(fx, fy - 1, fx, fy - 16, 1.3, R.wood);
      g.poly([[fx - 9, fy - 24], [fx + 9, fy - 27], [fx + 9, fy - 17], [fx - 9, fy - 14]], R.wood, [-0.2, -0.2, 0.95]);
      for (let k = 0; k < 2; k++) g.capsule(fx - 6, fy - 21 + k * 3.5 - k * 0.2, fx + 6, fy - 23 + k * 3.5, 0.4, ramp("#5a3a24"), { edge: false });
      g.outline(); return { g, foot: [fx, fy] };
    }
    case "flowers": {
      const g = new Grid(16, 10); const cols = ["#f2a7c3", "#fff3c4", "#a08ce6", "#ffffff"];
      for (let k = 0; k < 5; k++) { const x = 2 + hash(seed, k) * 12, y = 2 + hash(k, seed) * 6; g.px(x, y + 1, "#3f7a40"); g.px(x, y, cols[(seed + k) % 4]); }
      return { g, foot: [8, 8] };
    }
    case "lamp": {
      const g = new Grid(16, 40); const fx = 8, fy = 37;
      g.groundShadow(fx + 1, fy, 4, 1.6);
      g.capsule(fx, fy - 1, fx, fy - 26, 1, R.metal);
      g.ellipse(fx, fy - 29, 3.2, 3.6, ramp("#ffe7a3"), { level: 3 });
      g.outline(); return { g, foot: [fx, fy] };
    }
    case "crate": { // caixote isométrico: tampo claro, lados com sombra
      const g = new Grid(24, 24); const fx = 12, fy = 21;
      g.poly([[fx - 9, fy - 13], [fx, fy - 17.5], [fx + 9, fy - 13], [fx, fy - 8.5]], R.wood, [-0.3, -0.9, 0.3]);
      g.poly([[fx - 9, fy - 13], [fx, fy - 8.5], [fx, fy], [fx - 9, fy - 4.5]], R.wood, [-0.7, 0, 0.7]);
      g.poly([[fx, fy - 8.5], [fx + 9, fy - 13], [fx + 9, fy - 4.5], [fx, fy]], R.wood, [0.8, 0, 0.6]);
      g.outline(); return { g, foot: [fx, fy] };
    }
  }
}
