"use client";
/* Mostra um sprite animado quadro a quadro num <canvas> pequeno, ampliado sem suavizar (pixels nítidos).
   Os quadros são desenhados uma vez por (aparência, direção, ação) e guardados. Com "reduzir movimento",
   fica no primeiro quadro. */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Grid } from "@/lib/sprite/raster";
import { FRAMES, FRAME_MS, type Anim, type Dir } from "@/lib/sprite/rig";

type Frame = { w: number; h: number; data: Uint8ClampedArray };
const cache = new Map<string, Frame[]>();
function frames(key: string, draw: (f: number) => Grid, n: number): Frame[] {
  let v = cache.get(key);
  if (!v) {
    v = Array.from({ length: n }, (_, f) => { const g = draw(f); return { w: g.w, h: g.h, data: g.toRGBA((g as Grid & { alpha?: number }).alpha ?? 1) }; });
    if (cache.size > 400) cache.clear();
    cache.set(key, v);
  }
  return v;
}

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => { const m = matchMedia("(prefers-reduced-motion: reduce)"); setR(m.matches); const on = () => setR(m.matches); m.addEventListener("change", on); return () => m.removeEventListener("change", on); }, []);
  return r;
}

export interface SpriteProps {
  /** chave estável da aparência (cache) */
  id: string;
  draw: (dir: Dir, anim: Anim, frame: number) => Grid;
  dir?: Dir; anim?: Anim;
  /** altura na tela, em px */
  size: number;
  /** recorte [x, y, largura, altura] (busto), para tamanhos pequenos */
  crop?: [number, number, number, number];
  still?: boolean; label?: string; className?: string;
  /** repete a ação; se falso, para no último quadro e chama onEnd */
  loop?: boolean; onEnd?: () => void;
}

export function Sprite({ id, draw, dir = "s", anim = "idle", size, crop, still, label, className, loop = true, onEnd }: SpriteProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const n = FRAMES[anim];
  const fr = useMemo(() => frames(`${id}|${dir}|${anim}`, f => draw(dir, anim, f), n), [id, dir, anim, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const [cx, cy, W, H] = crop ?? [0, 0, fr[0].w, fr[0].h];
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    let i = 0, timer: ReturnType<typeof setTimeout> | undefined, alive = true;
    const paint = () => {
      const f = fr[i];
      ctx.clearRect(0, 0, W, H);
      ctx.putImageData(new ImageData(new Uint8ClampedArray(f.data), f.w, f.h), -cx, -cy);
    };
    paint();
    if (still || reduced || n === 1) return;
    const tick = () => {
      if (!alive) return;
      if (i === n - 1 && !loop) { onEnd?.(); return; }
      i = (i + 1) % n; paint();
      timer = setTimeout(tick, FRAME_MS[anim] * (anim === "idle" && i === 0 ? 2.5 : 1));
    };
    // começa em momentos diferentes para vários sprites não "respirarem" juntos
    timer = setTimeout(tick, FRAME_MS[anim] * (1 + (id.length % 3) * 0.37));
    return () => { alive = false; clearTimeout(timer); };
  }, [fr, still, reduced, n, anim, loop, onEnd, W, H, cx, cy, id]);
  // o quadro tem margem (sombra, arma, chapéu); a figura ocupa ~85% da altura. Ampliação em passos de 0,5
  // (em telas 2x, cada pixel do sprite vira um número inteiro de pixels da tela); abaixo de 1x, reduz
  const want = size / (H * (crop ? 1 : 0.85)), k = want >= 1 ? Math.max(1, Math.round(want * 2) / 2) : want;
  return (
    <canvas ref={ref} width={W} height={H} className={`sprite ${className ?? ""}`}
      style={{ width: Math.round(W * k), height: Math.round(H * k) }}
      role={label ? "img" : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} />
  );
}
