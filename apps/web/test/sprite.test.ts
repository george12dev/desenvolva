import { describe, expect, it } from "vitest";
import { BODIES, CHAR_H, CHAR_W, DIRS, drawCharacter, mentorLook, SKINS, type Anim, type CharLook } from "../src/lib/sprite/rig";
import { DEFAULT_APPEARANCE, parseAppearance } from "../src/lib/appearance";
import { CLASSES, MENTORS } from "@desenvolva/shared";

const ANIMS: Anim[] = ["idle", "walk", "attack", "hurt", "sit"];
const look = (hat: CharLook["hat"], body: CharLook["body"]): CharLook => ({ ...CLASSES.find(c => c.hat === hat)!.palette, hat, body });
/** largura nos ombros: a linha mais estreita (pescoço) e, logo abaixo, a mais larga das 4 linhas seguintes */
function shoulderWidth(l: CharLook) {
  const g = drawCharacter(l, "s", "idle", 0);
  const w = Array.from({ length: g.h }, (_, y) => g.col.slice(y * g.w, (y + 1) * g.w).filter(Boolean).length);
  let neck = 20;
  for (let y = 20; y < 36; y++) if (w[y] < w[neck]) neck = y;
  return Math.max(...w.slice(neck + 1, neck + 5));
}

describe("sprites dos personagens", () => {
  // ~700 desenhos: junta os problemas e confere uma vez só (um expect por pixel deixava o teste lento no CI)
  it("desenha toda classe, corpo, direção e ação dentro do quadro", () => {
    const bad: string[] = [];
    for (const c of CLASSES) for (const body of BODIES) for (const d of DIRS) for (const a of ANIMS) {
      const g = drawCharacter({ ...c.palette, hat: c.hat, body, cape: c.tier === 2 }, d, a, 1);
      if (g.w !== CHAR_W) bad.push(`${c.id} ${body} ${d} ${a}: largura ${g.w}`);
      // nada encostado na borda de cima (chapéu ou cabelo cortado)
      else if (g.col.slice(0, g.w).some(px => px !== null)) bad.push(`${c.id} ${body} ${d} ${a}: encosta no topo`);
    }
    expect(bad).toEqual([]);
  }, 30_000);
  it("o corpo masculino tem ombros mais largos que o feminino, e o neutro fica no meio", () => {
    const m = shoulderWidth(look("aprendiz", "masc")), n = shoulderWidth(look("aprendiz", "neutro")), f = shoulderWidth(look("aprendiz", "fem"));
    expect(m).toBeGreaterThan(f);
    expect(n).toBeGreaterThanOrEqual(f);
    expect(m).toBeGreaterThanOrEqual(n);
  });
  it("cada corpo e cada tom de pele dão um desenho diferente", () => {
    const key = (l: CharLook) => drawCharacter(l, "se", "idle", 0).col.join(",");
    const bodies = new Set(BODIES.map(b => key(look("guardiao", b))));
    expect(bodies.size).toBe(BODIES.length);
    const skins = new Set(SKINS.map(s => key({ ...look("aprendiz", "masc"), skin: s })));
    expect(skins.size).toBe(SKINS.length);
  });
  it("as classes têm silhuetas diferentes, não só a cor", () => {
    const shape = (hat: CharLook["hat"]) => drawCharacter({ ...look("aprendiz", "masc"), hat }, "se", "idle", 0).col.map(c => (c ? 1 : 0)).join("");
    const hats = [...new Set(CLASSES.map(c => c.hat))];
    expect(new Set(hats.map(shape)).size).toBe(hats.length);
  });
  it("mentores têm corpo que combina com o nome, e os mais velhos têm barba", () => {
    const by = (id: string) => mentorLook(MENTORS.find(m => m.id === id)!, "aprendiz");
    expect(by("nina").body).toBe("fem");
    expect(by("tome").body).toBe("masc");
    expect(by("seneca").beard).toBe(true);
    expect(by("nina").beard).toBe(false);
  });
});

describe("aparência salva", () => {
  it("volta para o padrão quando não há nada ou o valor é inválido", () => {
    expect(parseAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance("{")).toEqual(DEFAULT_APPEARANCE);
    expect(parseAppearance(JSON.stringify({ body: "dragao", skin: 99 }))).toEqual(DEFAULT_APPEARANCE);
  });
  it("lê corpo e pele válidos", () => {
    expect(parseAppearance(JSON.stringify({ body: "masc", skin: 2 }))).toEqual({ body: "masc", skin: 2 });
  });
});
