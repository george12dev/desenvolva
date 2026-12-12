/* Modo jogo: o mundo aberto do Mapa. Um único mapa contínuo, sem telas de carregamento:
   o Campo de Treino no centro e as 6 regiões em volta, ligadas por portões nas bordas.
   Tudo aqui é determinístico (o mesmo mundo em qualquer aparelho) e não toca em XP nem em registros:
   andar não conta nada, só leva você até os NPCs, monstrinhos e chefes, que abrem as mesmas fichas de sempre. */
import { MENTORS, type Mentor } from "./rpg-world";

export type WorldTile = "grass" | "path" | "stone" | "sand" | "water";
export type WorldPropKind = "tree" | "pine" | "rock" | "fence" | "sign" | "flowers" | "bush" | "lamp" | "crate" | "dummy";
export interface WorldProp { kind: WorldPropKind; x: number; y: number; seed: number }
export interface WorldRegion { id: string; theme: string; bx: number; by: number }
export type Pt = { x: number; y: number };

/** Lado de cada bloco (região) e do mundo, em ladrilhos. */
export const BLOCK = 20;
export const WORLD = BLOCK * 3;

/* 3x3 blocos: as 6 regiões, o Campo no meio e dois lagos nos cantos de baixo (dão forma ao mundo). */
export const WORLD_REGIONS: WorldRegion[] = [
  { id: "floresta", theme: "floresta", bx: 0, by: 0 }, { id: "vale", theme: "vale", bx: 1, by: 0 }, { id: "montanhas", theme: "montanhas", bx: 2, by: 0 },
  { id: "templo", theme: "templo", bx: 0, by: 1 }, { id: "campo", theme: "campo", bx: 1, by: 1 }, { id: "jardim", theme: "jardim", bx: 2, by: 1 },
  { id: "lago-oeste", theme: "templo", bx: 0, by: 2 }, { id: "horizonte", theme: "horizonte", bx: 1, by: 2 }, { id: "lago-leste", theme: "jardim", bx: 2, by: 2 }
];
const LAKES = new Set(["lago-oeste", "lago-leste"]);
/** Regiões onde dá para andar (os lagos ficam de fora). */
export const WALK_REGIONS = WORLD_REGIONS.filter(r => !LAKES.has(r.id));
const REGION_AT = new Map(WORLD_REGIONS.map(r => [`${r.bx},${r.by}`, r]));

const hash = (x: number, y: number, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < WORLD && y < WORLD;

export function regionAt(x: number, y: number): WorldRegion {
  const bx = Math.min(2, Math.max(0, Math.floor(x / BLOCK))), by = Math.min(2, Math.max(0, Math.floor(y / BLOCK)));
  return REGION_AT.get(`${bx},${by}`)!;
}
/** Centro de uma região (onde fica a praça com os NPCs). */
export function regionCenter(id: string): Pt {
  const r = WORLD_REGIONS.find(w => w.id === id) ?? REGION_AT.get("1,1")!;
  return { x: r.bx * BLOCK + BLOCK / 2, y: r.by * BLOCK + BLOCK / 2 };
}
export const WORLD_START: Pt = { x: BLOCK + BLOCK / 2, y: BLOCK + BLOCK / 2 + 2 };

const MID = BLOCK / 2;
/** Posição dentro do bloco (0..BLOCK-1). */
const local = (x: number, y: number) => ({ lx: x % BLOCK, ly: y % BLOCK });
/** Está numa abertura (portão) da borda do bloco, na direção de um vizinho onde dá para andar? */
function gate(x: number, y: number): boolean {
  const { lx, ly } = local(x, y), r = regionAt(x, y);
  const near = (v: number) => Math.abs(v - MID) <= 1;
  const walk = (bx: number, by: number) => { const n = REGION_AT.get(`${bx},${by}`); return !!n && !LAKES.has(n.id); };
  if (ly === 0 && near(lx)) return walk(r.bx, r.by - 1);
  if (ly === BLOCK - 1 && near(lx)) return walk(r.bx, r.by + 1);
  if (lx === 0 && near(ly)) return walk(r.bx - 1, r.by);
  if (lx === BLOCK - 1 && near(ly)) return walk(r.bx + 1, r.by);
  return false;
}
/** Borda do bloco (cerca viva de árvores), menos os portões. */
const edge = (x: number, y: number) => { const { lx, ly } = local(x, y); return (lx === 0 || ly === 0 || lx === BLOCK - 1 || ly === BLOCK - 1) && !gate(x, y); };
/** Estrada em cruz que liga a praça de cada região aos portões. */
const road = (x: number, y: number) => { const { lx, ly } = local(x, y); return Math.abs(lx - MID) <= 1 || Math.abs(ly - MID) <= 1; };
const plaza = (x: number, y: number) => { const { lx, ly } = local(x, y); return Math.abs(lx - MID) <= 3 && Math.abs(ly - MID) <= 3; };

export function tileAt(x: number, y: number): WorldTile {
  if (!inside(x, y)) return "water";
  const r = regionAt(x, y), { lx, ly } = local(x, y);
  if (LAKES.has(r.id)) {
    const d = Math.hypot(lx - MID + 0.5, ly - MID + 0.5);
    return d < 7.5 ? "water" : d < 8.6 ? "sand" : "grass";
  }
  if (plaza(x, y)) return r.id === "campo" || r.id === "templo" ? "stone" : "path";
  if (road(x, y) && !edge(x, y)) return "path";
  // um laguinho em cada região com água (Jardim e Templo), num canto
  if ((r.id === "jardim" || r.id === "templo") && Math.hypot(lx - 15, ly - 15) < 2.6) return "water";
  if (r.id === "horizonte" && ly >= 15 && lx >= 3 && lx <= 7) return "sand";
  return "grass";
}

const TREE_OF: Record<string, WorldPropKind[]> = {
  floresta: ["tree", "tree", "pine", "bush"], vale: ["tree", "bush", "flowers", "flowers"], montanhas: ["pine", "rock", "rock", "pine"],
  templo: ["tree", "bush", "rock", "flowers"], campo: ["tree", "bush", "flowers", "rock"], jardim: ["flowers", "bush", "tree", "flowers"],
  horizonte: ["tree", "flowers", "bush", "rock"], "lago-oeste": ["pine", "tree"], "lago-leste": ["tree", "bush"]
};
const DENSITY: Record<string, number> = { floresta: 0.2, montanhas: 0.16, vale: 0.08, templo: 0.08, campo: 0.06, jardim: 0.12, horizonte: 0.07, "lago-oeste": 0.18, "lago-leste": 0.18 };

let PROPS: WorldProp[] | null = null;
/** Objetos do cenário: cerca viva nas bordas, árvores e pedras espalhadas, bonecos e placas no Campo. */
export function worldProps(): WorldProp[] {
  if (PROPS) return PROPS;
  const out: WorldProp[] = [];
  for (let y = 0; y < WORLD; y++) for (let x = 0; x < WORLD; x++) {
    const r = regionAt(x, y), kinds = TREE_OF[r.id], t = tileAt(x, y), h = hash(x, y, 11);
    if (edge(x, y)) {
      // uma fileira só entre duas regiões (a de cima/esquerda de cada bloco) e a borda de fora do mundo
      const { lx, ly } = local(x, y), outer = x === WORLD - 1 || y === WORLD - 1;
      if ((lx === 0 || ly === 0 || outer) && (x + y) % (r.id === "floresta" ? 2 : 3) === 0) out.push({ kind: r.id === "montanhas" ? "pine" : "tree", x, y, seed: Math.floor(h * 4) });
      continue;
    }
    if (t !== "grass" || road(x, y)) continue;
    const { lx, ly } = local(x, y);
    if (Math.abs(lx - MID) <= 5 && Math.abs(ly - MID) <= 5) continue; // em volta da praça fica livre
    if (h < DENSITY[r.id]) out.push({ kind: kinds[Math.floor(hash(x, y, 5) * kinds.length)], x, y, seed: Math.floor(hash(x, y, 9) * 4) });
  }
  // Campo de Treino: bonecos, placa, postes e caixas em volta do calçamento
  const c = (dx: number, dy: number) => ({ x: BLOCK + MID + dx, y: BLOCK + MID + dy });
  const fixed: [WorldPropKind, Pt][] = [["dummy", c(3, -3)], ["dummy", c(-3, -3)], ["dummy", c(3, 3)], ["sign", c(-2, 4)], ["lamp", c(-4, -4)], ["lamp", c(4, 4)], ["crate", c(5, -2)], ["crate", c(5, -1)]];
  for (const [kind, p] of fixed) out.push({ kind, ...p, seed: 0 });
  // placa e postes em cada praça das regiões
  for (const r of WALK_REGIONS) if (r.id !== "campo") { const o = regionCenter(r.id); out.push({ kind: "sign", x: o.x - 2, y: o.y + 4, seed: 0 }, { kind: "lamp", x: o.x + 4, y: o.y - 4, seed: 0 }); }
  PROPS = out;
  return out;
}
let BLOCKED: Set<string> | null = null;
const SOLID = new Set<WorldPropKind>(["tree", "pine", "rock", "fence", "sign", "lamp", "crate", "dummy", "bush"]);
/** Não dá para pisar: fora do mapa, água e objetos sólidos (flores dá). */
export function blockedAt(x: number, y: number): boolean {
  if (!inside(x, y)) return true;
  if (tileAt(x, y) === "water") return true;
  if (!BLOCKED) BLOCKED = new Set(worldProps().filter(p => SOLID.has(p.kind)).map(p => `${p.x},${p.y}`));
  return BLOCKED.has(`${x},${y}`);
}

/** Onde cada NPC fica: na praça da sua região, em volta do centro, sem um em cima do outro. */
export function npcSpots(mentors: Mentor[] = MENTORS): Record<string, Pt> {
  const RING: [number, number][] = [[-2, -2], [2, -2], [-2, 2], [2, 2], [0, -3], [-3, 0], [3, 0], [0, 3]];
  const used: Record<string, number> = {};
  const out: Record<string, Pt> = {};
  for (const m of mentors) {
    const o = regionCenter(m.region), i = used[m.region] = (used[m.region] ?? -1) + 1;
    const [dx, dy] = RING[i % RING.length];
    out[m.id] = { x: o.x + dx, y: o.y + dy };
  }
  return out;
}

/** O ladrilho livre mais perto (em espiral), para um toque na água ou numa árvore. */
export function nearestFree(p: Pt): Pt | null {
  const x0 = Math.round(p.x), y0 = Math.round(p.y);
  for (let r = 0; r <= 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (!blockedAt(x0 + dx, y0 + dy)) return { x: x0 + dx, y: y0 + dy };
  }
  return null;
}

/** Caminho em ladrilhos (A*, 8 direções sem cortar quina). Vazio se já está lá ou não há caminho. */
export function findPath(from: Pt, to: Pt, maxNodes = 6000): Pt[] {
  const s = { x: Math.round(from.x), y: Math.round(from.y) };
  const goal = blockedAt(Math.round(to.x), Math.round(to.y)) ? nearestFree(to) : { x: Math.round(to.x), y: Math.round(to.y) };
  if (!goal || (goal.x === s.x && goal.y === s.y)) return [];
  const key = (x: number, y: number) => y * WORLD + x;
  const g = new Map<number, number>([[key(s.x, s.y), 0]]);
  const came = new Map<number, number>();
  const hf = (x: number, y: number) => { const dx = Math.abs(x - goal.x), dy = Math.abs(y - goal.y); return Math.max(dx, dy) + 0.41 * Math.min(dx, dy); };
  const open: [number, number][] = [[hf(s.x, s.y), key(s.x, s.y)]]; // [f, nó]; lista pequena, ordenada na inserção
  const closed = new Set<number>();
  let n = 0;
  while (open.length && n++ < maxNodes) {
    const [, cur] = open.shift()!;
    if (closed.has(cur)) continue;
    closed.add(cur);
    const cx = cur % WORLD, cy = Math.floor(cur / WORLD);
    if (cx === goal.x && cy === goal.y) {
      const path: Pt[] = [];
      for (let k: number | undefined = cur; k !== undefined && k !== key(s.x, s.y); k = came.get(k)) path.push({ x: k % WORLD, y: Math.floor(k / WORLD) });
      return path.reverse();
    }
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (blockedAt(nx, ny)) continue;
      if (dx && dy && (blockedAt(cx + dx, cy) || blockedAt(cx, cy + dy))) continue; // sem cortar quina
      const nk = key(nx, ny), ng = g.get(cur)! + (dx && dy ? 1.41 : 1);
      if (ng >= (g.get(nk) ?? Infinity)) continue;
      g.set(nk, ng); came.set(nk, cur);
      const f = ng + hf(nx, ny);
      let i = open.length; while (i > 0 && open[i - 1][0] > f) i--;
      open.splice(i, 0, [f, nk]);
    }
  }
  return [];
}
