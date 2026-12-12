import { describe, expect, it } from "vitest";
import { MENTORS, WALK_REGIONS, WORLD, WORLD_START, blockedAt, findPath, nearestFree, npcSpots, regionAt, regionCenter, tileAt, worldProps } from "../src";

const reachable = (() => {
  // todos os ladrilhos alcançáveis a partir do início (busca em largura, 4 direções)
  const seen = new Set<string>([`${WORLD_START.x},${WORLD_START.y}`]);
  const q = [WORLD_START];
  while (q.length) {
    const p = q.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = p.x + dx, y = p.y + dy, k = `${x},${y}`;
      if (!seen.has(k) && !blockedAt(x, y)) { seen.add(k); q.push({ x, y }); }
    }
  }
  return seen;
})();

describe("mundo aberto", () => {
  it("começa no Campo de Treino, num lugar livre", () => {
    expect(regionAt(WORLD_START.x, WORLD_START.y).id).toBe("campo");
    expect(blockedAt(WORLD_START.x, WORLD_START.y)).toBe(false);
  });
  it("tem as 6 regiões e o Campo, todas alcançáveis a pé a partir do início", () => {
    expect(WALK_REGIONS.map(r => r.id).sort()).toEqual(["campo", "floresta", "horizonte", "jardim", "montanhas", "templo", "vale"]);
    for (const r of WALK_REGIONS) { const c = regionCenter(r.id); expect(reachable.has(`${c.x},${c.y}`), r.id).toBe(true); }
  });
  it("cada mentor tem um lugar livre e alcançável na própria região", () => {
    const spots = npcSpots();
    for (const m of MENTORS) {
      const p = spots[m.id];
      expect(regionAt(p.x, p.y).id, m.id).toBe(m.region);
      expect(blockedAt(p.x, p.y), m.id).toBe(false);
      expect(reachable.has(`${p.x},${p.y}`), m.id).toBe(true);
    }
    const keys = Object.values(spots).map(p => `${p.x},${p.y}`);
    expect(new Set(keys).size).toBe(keys.length); // ninguém em cima de ninguém
  });
  it("fora do mapa e na água não dá para pisar; o mundo é sempre o mesmo", () => {
    expect(blockedAt(-1, 5)).toBe(true);
    expect(blockedAt(WORLD, 5)).toBe(true);
    expect(tileAt(50, 50)).toBe("water"); // lago do canto
    expect(blockedAt(50, 50)).toBe(true);
    expect(worldProps()).toBe(worldProps());
    expect(worldProps().length).toBeGreaterThan(100);
  });
  it("o caminho anda só por ladrilhos livres, passo a passo, sem cortar quina", () => {
    const to = regionCenter("montanhas");
    const path = findPath(WORLD_START, to);
    expect(path.at(-1)).toEqual(to);
    let prev = WORLD_START;
    for (const p of path) {
      expect(blockedAt(p.x, p.y)).toBe(false);
      const dx = p.x - prev.x, dy = p.y - prev.y;
      expect(Math.max(Math.abs(dx), Math.abs(dy))).toBe(1);
      if (dx && dy) { expect(blockedAt(prev.x + dx, prev.y)).toBe(false); expect(blockedAt(prev.x, prev.y + dy)).toBe(false); }
      prev = p;
    }
  });
  it("tocar na água ou numa árvore leva ao lugar livre mais perto", () => {
    const p = findPath(WORLD_START, { x: 50, y: 50 });
    expect(p.length).toBeGreaterThan(0);
    const end = p.at(-1)!;
    expect(blockedAt(end.x, end.y)).toBe(false);
    expect(nearestFree({ x: 50, y: 50 })).not.toBeNull();
  });
  it("já estando no lugar, não há caminho", () => {
    expect(findPath(WORLD_START, WORLD_START)).toEqual([]);
  });
});
