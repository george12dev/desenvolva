"use client";
/* Palco 2.5D: chão isométrico em pixel art com sprites 2D andando por cima, como nos RPGs 2.5D clássicos.
   Os personagens passeiam sozinhos (nada para controlar, nada a perder). Tocar num mentor ou monstro abre a ficha dele.
   Para leitores de tela, a cena tem uma descrição e os mesmos atalhos aparecem como botões logo abaixo. */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Grid } from "@/lib/sprite/raster";
import { drawCharacter, drawMonster, FRAMES, FRAME_MS, type Anim, type CharLook, type Dir, type MonLook } from "@/lib/sprite/rig";
import { drawProp, paintSides, paintTile, THEMES, TH, TW, type PropKind, type Tile } from "@/lib/sprite/iso";

export interface SceneActor {
  id: string; kind: "char" | "mon"; look: CharLook | MonLook; x: number; y: number;
  /** passeia pela área; sem isso fica parado no lugar, virado para `dir` */
  wander?: boolean; dir?: Dir; label: string; onClick?: () => void;
  /** treina num boneco: anda até ele e dá golpes de vez em quando */
  trainAt?: [number, number];
  /** marcador em cima da cabeça: "!" conversa nova, "?" voltar para receber */
  mark?: "!" | "?";
}
export interface SceneProp { kind: PropKind; x: number; y: number; seed?: number; accent?: string }
export interface SceneDef { cols: number; rows: number; theme: keyof typeof THEMES; tile: (x: number, y: number) => Tile; props: SceneProp[]; actors: SceneActor[]; blocked?: (x: number, y: number) => boolean }

const toCanvas = (g: Grid) => {
  const c = document.createElement("canvas"); c.width = g.w; c.height = g.h;
  c.getContext("2d")!.putImageData(new ImageData(g.toRGBA((g as Grid & { alpha?: number }).alpha ?? 1) as unknown as Uint8ClampedArray<ArrayBuffer>, g.w, g.h), 0, 0);
  return c;
};
const frameCache = new Map<string, HTMLCanvasElement[]>();
function framesOf(a: SceneActor, dir: Dir, anim: Anim) {
  const key = `${a.kind}|${JSON.stringify(a.look)}|${dir}|${anim}`;
  let v = frameCache.get(key);
  if (!v) {
    v = Array.from({ length: FRAMES[anim] }, (_, f) => toCanvas(a.kind === "char" ? drawCharacter(a.look as CharLook, dir, anim, f) : drawMonster(a.look as MonLook, dir, anim, f)));
    if (frameCache.size > 300) frameCache.clear();
    frameCache.set(key, v);
  }
  return v;
}
/** Direção do sprite a partir do movimento na grade (convertido para a tela). */
function dirOf(dx: number, dy: number): Dir {
  const vx = dx - dy, vy = (dx + dy) / 2;
  const a = (Math.atan2(vy, vx) * 180) / Math.PI; // 0 = direita, 90 = baixo
  const D: Dir[] = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];
  return D[((Math.round(a / 45) % 8) + 8) % 8];
}
/* Balão de pixel com "!" ou "?" (glifos 3x5), como nos RPGs clássicos. */
const GLYPH: Record<"!" | "?", string[]> = { "!": [".#.", ".#.", ".#.", "...", ".#."], "?": ["##.", "..#", ".#.", "...", ".#."] };
function drawMark(ctx: CanvasRenderingContext2D, m: "!" | "?", cx: number, top: number) {
  const w = 9, h = 11, x = Math.round(cx - w / 2), y = Math.round(top - h);
  ctx.fillStyle = "#3a2a10"; ctx.fillRect(x - 1, y, w + 2, h); ctx.fillRect(x, y - 1, w, h + 2); // contorno
  ctx.fillStyle = m === "?" ? "#9fe3d2" : "#f3d48b"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = m === "?" ? "#d8fff5" : "#fff3c4"; ctx.fillRect(x + 1, y + 1, w - 2, 2); // brilho
  ctx.fillStyle = "#3a2a10"; ctx.fillRect(Math.round(cx) - 1, y + h + 1, 3, 1); ctx.fillRect(Math.round(cx), y + h + 2, 1, 1); // ponta
  ctx.fillStyle = "#2a1c06";
  GLYPH[m].forEach((row, j) => [...row].forEach((c, i) => { if (c === "#") ctx.fillRect(x + 3 + i, y + 3 + j, 1, 1); }));
}
const rnd = (s: number) => { const x = Math.sin(s * 12.9898) * 43758.5453; return x - Math.floor(x); };

interface Live { a: SceneActor; x: number; y: number; tx: number; ty: number; dir: Dir; anim: Anim; f: number; ft: number; wait: number; seed: number }

export function IsoScene({ def, label }: { def: SceneDef; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [reduced, setReduced] = useState(false);
  useEffect(() => { setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  const ox = def.rows * (TW / 2) + 8, oy = 34;
  const W = (def.cols + def.rows) * (TW / 2) + 16, H = (def.cols + def.rows) * (TH / 2) + oy + 18;
  const toScreen = (x: number, y: number) => [ox + (x - y) * (TW / 2), oy + (x + y) * (TH / 2)] as const;

  // chão pintado uma vez
  const ground = useMemo(() => {
    if (typeof document === "undefined") return null;
    const th = THEMES[def.theme];
    const buf = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < def.rows; y++) for (let x = 0; x < def.cols; x++) { const [sx, sy] = toScreen(x, y); paintTile(buf, W, H, Math.round(sx - TW / 2), Math.round(sy), def.tile(x, y), th, x, y); }
    paintSides(buf, W, H, ox, oy, def.cols, def.rows, th);
    const c = document.createElement("canvas"); c.width = W; c.height = H; c.getContext("2d")!.putImageData(new ImageData(buf, W, H), 0, 0);
    return c;
  }, [def, W, H]); // eslint-disable-line react-hooks/exhaustive-deps
  const props = useMemo(() => typeof document === "undefined" ? [] : def.props.map(p => { const d = drawProp(p.kind, p.seed ?? 0, p.accent); return { p, c: toCanvas(d.g), foot: d.foot }; }), [def.props]);
  const live = useRef<Live[]>([]);
  useEffect(() => {
    live.current = def.actors.map((a, i) => ({ a, x: a.x, y: a.y, tx: a.x, ty: a.y, dir: a.dir ?? "s", anim: "idle", f: 0, ft: 0, wait: 10 + i * 7, seed: i * 31 + 7 }));
  }, [def.actors]);

  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx || !ground) return;
    ctx.imageSmoothingEnabled = false;
    const free = (x: number, y: number) => x >= 0.3 && y >= 0.3 && x <= def.cols - 1.3 && y <= def.rows - 1.3 && !def.blocked?.(Math.round(x), Math.round(y));
    let last = performance.now(), raf = 0, alive = true;
    const step = (dt: number) => {
      for (const l of live.current) {
        l.ft += dt;
        if (l.ft >= FRAME_MS[l.anim]) { l.ft = 0; l.f = (l.f + 1) % FRAMES[l.anim]; if (l.anim === "attack" && l.f === 0) { l.anim = "idle"; l.wait = 14; } }
        if (!l.a.wander || reduced) continue;
        const dx = l.tx - l.x, dy = l.ty - l.y, d = Math.hypot(dx, dy);
        if (d > 0.05) {
          const sp = (l.a.kind === "mon" ? 0.9 : 1.2) * dt / 1000;
          l.x += (dx / d) * Math.min(sp, d); l.y += (dy / d) * Math.min(sp, d);
          const nd = dirOf(dx, dy); if (nd !== l.dir) l.dir = nd;
          if (l.anim !== "walk") { l.anim = "walk"; l.f = 0; }
        } else if (l.anim === "walk") { l.anim = "idle"; l.f = 0; l.wait = 20 + Math.floor(rnd(l.seed++) * 40);
          if (l.a.trainAt && Math.hypot(l.x - l.a.trainAt[0], l.y - l.a.trainAt[1]) < 1.3) { l.anim = "attack"; l.f = 0; l.dir = dirOf(l.a.trainAt[0] - l.x, l.a.trainAt[1] - l.y); }
        } else if (l.anim === "idle" && --l.wait <= 0) {
          // próximo destino: perto do boneco de treino (às vezes) ou um ponto livre perto de onde está
          for (let k = 0; k < 8; k++) {
            const toDummy = l.a.trainAt && rnd(l.seed++) < 0.5;
            const nx = toDummy ? l.a.trainAt![0] + 1 : l.x + (rnd(l.seed++) - 0.5) * 5, ny = toDummy ? l.a.trainAt![1] : l.y + (rnd(l.seed++) - 0.5) * 5;
            if (free(nx, ny)) { l.tx = nx; l.ty = ny; break; }
          }
          l.wait = 30;
        }
      }
    };
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(ground, 0, 0);
      type D = { depth: number; fn: () => void };
      const list: D[] = [];
      for (const { p, c, foot } of props) { const [sx, sy] = toScreen(p.x, p.y); list.push({ depth: p.x + p.y, fn: () => ctx.drawImage(c, Math.round(sx - foot[0]), Math.round(sy + TH / 2 - foot[1])) }); }
      for (const l of live.current) {
        const fr = framesOf(l.a, l.dir, l.anim)[l.f % FRAMES[l.anim]];
        const [sx, sy] = toScreen(l.x, l.y);
        list.push({ depth: l.x + l.y + 0.01, fn: () => ctx.drawImage(fr, Math.round(sx - fr.width / 2), Math.round(sy + TH / 2 + 4 - fr.height)) });
      }
      list.sort((a, b) => a.depth - b.depth).forEach(d => d.fn());
      // marcadores por cima de tudo, com um pulinho
      const bob = reduced ? 0 : Math.round(Math.sin(performance.now() / 260) * 1.5);
      for (const l of live.current) if (l.a.mark) {
        const fr = framesOf(l.a, l.dir, l.anim)[0];
        const [sx, sy] = toScreen(l.x, l.y);
        drawMark(ctx, l.a.mark, sx, sy + TH / 2 + 4 - fr.height + 6 + bob);
      }
    };
    const loop = (t: number) => {
      if (!alive) return;
      const dt = Math.min(100, t - last); last = t;
      step(dt); draw();
      raf = requestAnimationFrame(loop);
    };
    draw();
    if (!reduced) raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [ground, props, reduced, def, W, H]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Tocar na cena: abre a ficha do mentor ou monstro mais perto do toque. */
  const click = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * W, my = ((e.clientY - r.top) / r.height) * H;
    let best: Live | null = null, bd = 18;
    for (const l of live.current) {
      if (!l.a.onClick) continue;
      const [sx, sy] = toScreen(l.x, l.y);
      const d = Math.hypot(mx - sx, my - (sy - 10));
      if (d < bd) { bd = d; best = l; }
    }
    best?.a.onClick?.();
  };
  const clickable = def.actors.filter(a => a.onClick);
  return (
    <figure className="iso">
      <canvas ref={ref} width={W} height={H} onClick={click} role="img" aria-label={label}
        style={{ width: "100%", maxWidth: W * 3 + "px", aspectRatio: `${W} / ${H}`, cursor: clickable.length ? "pointer" : undefined }} />
      {clickable.length > 0 && (
        <figcaption className="iso-cap">
          {clickable.map(a => <button key={a.id} type="button" className={`chip ${a.mark ? "sel" : ""}`} onClick={a.onClick} aria-label={a.mark ? `${a.label} (${a.mark === "?" ? "recompensa para receber" : "tem algo para você"})` : undefined}>{a.mark && <b aria-hidden>{a.mark}</b>}{a.label}</button>)}
        </figcaption>
      )}
    </figure>
  );
}
