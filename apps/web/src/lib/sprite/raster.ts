/* Rasterizador de pixel art, sem DOM: desenha formas numa grade pequena, com sombreado suave
   (normal de esfera/cilindro contra uma luz do alto à esquerda), contorno escuro colorido e
   linhas internas onde uma peça passa por cima de outra. É a mesma ideia dos sprites 2D de RPGs
   2.5D clássicos: personagens "pré-iluminados" como se fossem 3D, mas desenhados pixel a pixel. */

export type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
const toHex = (c: RGB) => "#" + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return toHex([0, 1, 2].map(i => x[i] + (y[i] - x[i]) * t) as RGB); };

/** Rampa de 4 tons com desvio de matiz (sombras puxam para roxo, luz para amarelo) + cor de contorno. */
export interface Ramp { c: [string, string, string, string]; out: string }
export function ramp(base: string): Ramp {
  return { c: [mix(base, "#2a1838", 0.55), mix(base, "#3d2b55", 0.3), base, mix(base, "#fff6dc", 0.42)], out: mix(base, "#160d1f", 0.8) };
}
const flat = (c: string): Ramp => ({ c: [c, c, c, c], out: mix(c, "#160d1f", 0.8) });
export { flat };

/** Luz do alto à esquerda, um pouco para fora da tela. */
const L = (() => { const v = [-0.5, -0.65, 0.58]; const n = Math.hypot(...v); return v.map(x => x / n); })();
/** Nível 0..3 da rampa a partir de uma normal. Faixas largas: poucos tons, como pixel art feita à mão. */
export const shadeLevel = (nx: number, ny: number, nz: number) => {
  const d = nx * L[0] + ny * L[1] + nz * L[2];
  return d < 0.02 ? 0 : d < 0.4 ? 1 : d < 0.83 ? 2 : 3;
};

/** Sombreado suave (rostos e cabelo): quase tudo no tom base, sombra só na borda de baixo/direita. */
export const softLevel = (nx: number, ny: number, nz: number) => {
  const d = nx * L[0] + ny * L[1] + nz * L[2];
  return d < -0.05 ? 1 : d < 0.72 ? 2 : 3;
};

export interface FillOpts { edge?: boolean; level?: number; alpha?: boolean; soft?: boolean }
type Normal = [number, number, number] | null;

export class Grid {
  w: number; h: number;
  col: (string | null)[]; part: Int16Array; rmp: (Ramp | null)[];
  shadow: Uint8Array;
  private nextPart = 1;
  constructor(w: number, h: number) {
    this.w = w; this.h = h;
    this.col = new Array(w * h).fill(null); this.part = new Int16Array(w * h); this.rmp = new Array(w * h).fill(null);
    this.shadow = new Uint8Array(w * h);
  }
  /** Preenche os pixels cujo centro passa no teste; o teste devolve a normal da superfície (ou null = fora). */
  fill(x0: number, y0: number, x1: number, y1: number, test: (x: number, y: number) => Normal, r: Ramp, o: FillOpts = {}) {
    const id = this.nextPart++;
    const xa = Math.max(0, Math.floor(x0)), xb = Math.min(this.w - 1, Math.ceil(x1)), ya = Math.max(0, Math.floor(y0)), yb = Math.min(this.h - 1, Math.ceil(y1));
    const inside = new Map<number, Normal>();
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) { const n = test(x + 0.5, y + 0.5); if (n) inside.set(y * this.w + x, n); }
    for (const [i, n] of inside) {
      const x = i % this.w, y = (i / this.w) | 0;
      const lvl = o.level ?? (o.soft ? softLevel(n![0], n![1], n![2]) : shadeLevel(n![0], n![1], n![2]));
      let c = r.c[lvl];
      if (o.edge !== false && this.col[i]) {
        // borda da peça nova sobre outra peça: linha interna (contorno suave, um tom de sombra)
        const border = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const xx = x + dx, yy = y + dy; return xx < 0 || yy < 0 || xx >= this.w || yy >= this.h || !inside.has(yy * this.w + xx); });
        if (border && this.part[i] !== id) c = mix(r.out, r.c[1], 0.35);
      }
      this.col[i] = c; this.part[i] = id; this.rmp[i] = r;
    }
    return id;
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, r: Ramp, o?: FillOpts, clip?: (x: number, y: number, n: [number, number, number]) => boolean) {
    return this.fill(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (x, y) => {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, q = nx * nx + ny * ny;
      if (q > 1) return null;
      const n: [number, number, number] = [nx, ny, Math.sqrt(1 - q)];
      return clip && !clip(x, y, n) ? null : n;
    }, r, o);
  }
  /** Cápsula (membros, cabos): distância ao segmento menor que o raio; normal de cilindro. */
  capsule(x1: number, y1: number, x2: number, y2: number, rad: number, r: Ramp, o?: FillOpts, rad2 = rad) {
    const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1e-6, m = Math.max(rad, rad2) + 1;
    return this.fill(Math.min(x1, x2) - m, Math.min(y1, y2) - m, Math.max(x1, x2) + m, Math.max(y1, y2) + m, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len2));
      const px = x1 + dx * t, py = y1 + dy * t, rr = rad + (rad2 - rad) * t;
      const nx = (x - px) / rr, ny = (y - py) / rr, q = nx * nx + ny * ny;
      return q > 1 ? null : [nx, ny, Math.sqrt(1 - q)];
    }, r, o);
  }
  /** Polígono convexo ou não (par-ímpar), com uma normal fixa (superfícies planas: capa, chapéu, livro). */
  poly(pts: [number, number][], r: Ramp, normal: [number, number, number] = [0, 0, 1], o?: FillOpts) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    return this.fill(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => {
      let ins = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
      }
      return ins ? normal : null;
    }, r, o);
  }
  px(x: number, y: number, c: string) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.col[y * this.w + x] = c;
  }
  /** Sombra no chão (semitransparente), por baixo de tudo. */
  groundShadow(cx: number, cy: number, rx: number, ry: number, strength = 1) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry, q = nx * nx + ny * ny;
      if (q <= 1) this.shadow[y * this.w + x] = Math.round((q < 0.45 ? 110 : 70) * strength);
    }
  }
  /** Contorno externo de 1 pixel na cor escura da peça vizinha (contorno colorido, não preto puro). */
  outline() {
    const add: [number, string][] = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const i = y * this.w + x;
      if (this.col[i]) continue;
      for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= this.w || yy >= this.h) continue;
        const r = this.rmp[yy * this.w + xx];
        if (this.col[yy * this.w + xx] && r) { add.push([i, r.out]); break; }
      }
    }
    for (const [i, c] of add) this.col[i] = c;
  }
  /** Espelha na horizontal (direções para a esquerda reaproveitam as da direita, como nos sprites clássicos). */
  mirror() {
    const f = <T,>(a: T[] | Int16Array | Uint8Array) => { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w >> 1; x++) { const i = y * this.w + x, j = y * this.w + (this.w - 1 - x); const t = a[i]; a[i] = a[j]; a[j] = t; } };
    f(this.col); f(this.part); f(this.rmp); f(this.shadow);
  }
  /** Tinge tudo (quadro de "ferido": um clarão avermelhado). */
  tint(c: string, t: number) { for (let i = 0; i < this.col.length; i++) { const v = this.col[i]; if (v) this.col[i] = mix(v, c, t); } }
  toRGBA(alpha = 1): Uint8ClampedArray {
    const out = new Uint8ClampedArray(this.w * this.h * 4);
    for (let i = 0; i < this.col.length; i++) {
      const c = this.col[i];
      if (c) { const [r, g, b] = hex(c); out.set([r, g, b, Math.round(255 * alpha)], i * 4); }
      else if (this.shadow[i]) out.set([20, 12, 30, Math.round(this.shadow[i] * alpha)], i * 4);
    }
    return out;
  }
}
