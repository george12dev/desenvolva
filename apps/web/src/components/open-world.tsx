"use client";
/* Modo jogo: o Mapa vira um mundo aberto. Um mapa só, contínuo: o Campo de Treino no meio e as 6 regiões em volta.
   Toque no chão para andar (o personagem desvia das coisas); toque num NPC, monstrinho ou chefe para ir até ele,
   e ao chegar abre a mesma ficha de sempre. No computador, setas ou WASD andam e Enter fala com quem está perto.
   Andar não dá nem tira XP e não conta como nada: é só outro jeito de chegar às mesmas conversas.
   A câmera segue você e só a parte visível é desenhada; com "reduzir movimento", o personagem chega na hora. */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MENTORS, WORLD, WORLD_START, bestiary, blockedAt, findPath, npcSpots, regionAt, regionCenter, tileAt, worldProps,
  type Pt
} from "@desenvolva/shared";
import type { Grid } from "@/lib/sprite/raster";
import { drawCharacter, drawMonster, FRAMES, FRAME_MS, mentorLook, type Anim, type CharLook, type Dir, type MonLook } from "@/lib/sprite/rig";
import { drawProp, paintSides, paintTile, THEMES, TH, TW } from "@/lib/sprite/iso";
import { useApp } from "./app-context";
import { useChar } from "./character";
import { useGear } from "./equipment";
import { charLook } from "./pixel";
import { useGuide, useNpcClick } from "./guide";
import { MonsterSheet } from "./bestiary";
import { BossSheet } from "./world";
import { HAT } from "./scenes";

const POS_KEY = "desenvolva.mundo.pos";
const HINT_KEY = "desenvolva.mundo.dica";
const OX = WORLD * (TW / 2) + 16, OY = 40;
const GW = WORLD * TW + 32, GH = WORLD * TH + OY + 30;
const toScreen = (x: number, y: number): [number, number] => [OX + (x - y) * (TW / 2), OY + (x + y) * (TH / 2)];
const toGrid = (sx: number, sy: number): Pt => { const a = (sx - OX) / (TW / 2), b = (sy - OY - TH / 2) / (TH / 2); return { x: (a + b) / 2, y: (b - a) / 2 }; };
const SPEED = 3.4; // ladrilhos por segundo

const toCanvas = (g: Grid) => {
  const c = document.createElement("canvas"); c.width = g.w; c.height = g.h;
  c.getContext("2d")!.putImageData(new ImageData(g.toRGBA((g as Grid & { alpha?: number }).alpha ?? 1) as unknown as Uint8ClampedArray<ArrayBuffer>, g.w, g.h), 0, 0);
  return c;
};
interface Who { id: string; kind: "char" | "mon"; look: CharLook | MonLook; home: Pt; label: string; onTalk?: () => void; mark?: "!" | "?"; roam?: number; dir?: Dir }
interface Live { w: Who; x: number; y: number; path: Pt[]; dir: Dir; anim: Anim; f: number; ft: number; wait: number; seed: number }
const frames = new Map<string, HTMLCanvasElement[]>();
function framesOf(w: Who, dir: Dir, anim: Anim) {
  const k = `${w.kind}|${JSON.stringify(w.look)}|${dir}|${anim}`;
  let v = frames.get(k);
  if (!v) {
    v = Array.from({ length: FRAMES[anim] }, (_, f) => toCanvas(w.kind === "char" ? drawCharacter(w.look as CharLook, dir, anim, f) : drawMonster(w.look as MonLook, dir, anim, f)));
    if (frames.size > 400) frames.clear();
    frames.set(k, v);
  }
  return v;
}
function dirOf(dx: number, dy: number): Dir {
  const vx = dx - dy, vy = (dx + dy) / 2;
  const a = (Math.atan2(vy, vx) * 180) / Math.PI;
  return (["e", "se", "s", "sw", "w", "nw", "n", "ne"] as Dir[])[((Math.round(a / 45) % 8) + 8) % 8];
}
const rnd = (s: number) => { const x = Math.sin(s * 12.9898) * 43758.5453; return x - Math.floor(x); };
const GLYPH: Record<"!" | "?", string[]> = { "!": [".#.", ".#.", ".#.", "...", ".#."], "?": ["##.", "..#", ".#.", "...", ".#."] };
function drawMark(ctx: CanvasRenderingContext2D, m: "!" | "?", cx: number, top: number) {
  const w = 9, h = 11, x = Math.round(cx - w / 2), y = Math.round(top - h);
  ctx.fillStyle = "#3a2a10"; ctx.fillRect(x - 1, y, w + 2, h); ctx.fillRect(x, y - 1, w, h + 2);
  ctx.fillStyle = m === "?" ? "#9fe3d2" : "#f3d48b"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#2a1c06";
  GLYPH[m].forEach((row, j) => [...row].forEach((c, i) => { if (c === "#") ctx.fillRect(x + 3 + i, y + 3 + j, 1, 1); }));
}
const shade = (hex: string, f = 0.62) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");

function loadPos(): Pt {
  try { const p = JSON.parse(localStorage.getItem(POS_KEY) || "null") as Pt | null; if (p && !blockedAt(Math.round(p.x), Math.round(p.y))) return p; } catch { /* sem armazenamento */ }
  return WORLD_START;
}

/** Chão do mundo inteiro, pintado uma vez (cada região com as cores dela). */
let GROUND: HTMLCanvasElement | null = null;
function ground() {
  if (GROUND) return GROUND;
  const buf = new Uint8ClampedArray(GW * GH * 4);
  for (let y = 0; y < WORLD; y++) for (let x = 0; x < WORLD; x++) {
    const [sx, sy] = toScreen(x, y);
    paintTile(buf, GW, GH, Math.round(sx - TW / 2), Math.round(sy), tileAt(x, y), THEMES[regionAt(x, y).theme] ?? THEMES.campo, x, y);
  }
  paintSides(buf, GW, GH, OX, OY, WORLD, WORLD, THEMES.campo, 14);
  const c = document.createElement("canvas"); c.width = GW; c.height = GH; c.getContext("2d")!.putImageData(new ImageData(buf, GW, GH), 0, 0);
  GROUND = c;
  return c;
}
let PROPS: { x: number; y: number; c: HTMLCanvasElement; foot: [number, number] }[] | null = null;
function props() {
  if (PROPS) return PROPS;
  const cache = new Map<string, { c: HTMLCanvasElement; foot: [number, number] }>();
  PROPS = worldProps().map(p => {
    const k = `${p.kind}|${p.seed}`;
    let d = cache.get(k);
    if (!d) { const g = drawProp(p.kind, p.seed, "#d96b6b"); d = { c: toCanvas(g.g), foot: g.foot }; cache.set(k, d); }
    return { x: p.x, y: p.y, ...d };
  });
  return PROPS;
}
/** Minimapa: um pixel por ladrilho, na cor do chão de cada região. */
let MINI: HTMLCanvasElement | null = null;
function mini() {
  if (MINI) return MINI;
  const c = document.createElement("canvas"); c.width = WORLD; c.height = WORLD;
  const ctx = c.getContext("2d")!;
  for (let y = 0; y < WORLD; y++) for (let x = 0; x < WORLD; x++) {
    const th = THEMES[regionAt(x, y).theme] ?? THEMES.campo, t = tileAt(x, y);
    ctx.fillStyle = t === "water" ? th.water[0] : t === "path" || t === "sand" ? th.path[0] : t === "stone" ? th.stone[0] : blockedAt(x, y) ? th.grass[2] : th.grass[0];
    ctx.fillRect(x, y, 1, 1);
  }
  MINI = c;
  return c;
}

export function OpenWorld() {
  const { state, content, sheet } = useApp();
  const c = useChar();
  const gear = useGear();
  const { marks } = useGuide();
  const npcClick = useNpcClick();
  const ref = useRef<HTMLCanvasElement>(null);
  const miniRef = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(false);
  const [place, setPlace] = useState<{ id: string; n: number }>({ id: regionAt(WORLD_START.x, WORLD_START.y).id, n: 0 });
  const [hint, setHint] = useState(false);
  useEffect(() => { setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches); try { setHint(localStorage.getItem(HINT_KEY) !== "visto"); } catch { setHint(true); } }, []);
  const names = useMemo(() => ({ campo: "Campo de Treino", ...Object.fromEntries(content.regions.map(r => [r.id, r.name])) }) as Record<string, string>, [content.regions]);
  const colorOf = (region: string) => content.skills.find(s => s.id === content.regions.find(r => r.id === region)?.skill)?.color ?? "#d9707a";

  // quem está no mundo: você, os mentores nas praças, os monstrinhos que você já conhece e os chefes ativos
  const cast = useMemo<Who[]>(() => {
    const spots = npcSpots();
    const out: Who[] = [];
    for (const m of MENTORS) out.push({ id: m.id, kind: "char", look: mentorLook(m, HAT[m.id] ?? "aprendiz"), home: spots[m.id], label: m.name, mark: marks[m.id], dir: "s", onTalk: () => npcClick(m.id) });
    bestiary(state.rpg).filter(b => b.known).forEach((b, i) => {
      const o = regionCenter(b.monster.regions[0] ?? "floresta"), a = (i * 2.4) % (Math.PI * 2);
      let home = { x: Math.round(o.x + Math.cos(a) * 6), y: Math.round(o.y + Math.sin(a) * 6) };
      if (blockedAt(home.x, home.y)) home = { x: o.x + 5, y: o.y };
      out.push({ id: "mon:" + b.monster.id, kind: "mon", look: b.monster.look, home, label: b.monster.name, roam: 2.5, onTalk: () => sheet(<MonsterSheet id={b.monster.id} />) });
    });
    state.rpg.bosses.filter(b => !b.defeatedTs).forEach((b, i) => {
      const o = regionCenter(b.region), col = colorOf(b.region);
      out.push({ id: "boss:" + b.id, kind: "mon", look: { body: col, dark: shade(col), accent: "#e7c67e", feature: "horns", scale: 1.25, crown: true }, home: { x: o.x + 6, y: o.y - 6 + i * 2 }, label: `Chefe: ${b.title}`, dir: "sw", onTalk: () => sheet(<BossSheet id={b.id} />) });
    });
    return out;
  }, [state.rpg, marks, content]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = useMemo(() => charLook(c.cls, gear), [c.cls, gear]);

  const me = useRef<Live | null>(null);
  const others = useRef<Live[]>([]);
  const goal = useRef<Live | null>(null); // com quem falar ao chegar
  const keys = useRef(new Set<string>());
  if (!me.current) { const p = typeof window === "undefined" ? WORLD_START : loadPos(); me.current = { w: { id: "me", kind: "char", look, home: p, label: "Você" }, x: p.x, y: p.y, path: [], dir: "s", anim: "idle", f: 0, ft: 0, wait: 0, seed: 1 }; }
  useEffect(() => { me.current!.w = { ...me.current!.w, look }; }, [look]);
  useEffect(() => {
    const prev = new Map(others.current.map(l => [l.w.id, l]));
    others.current = cast.map((w, i) => { const p = prev.get(w.id); return p ? { ...p, w } : { w, x: w.home.x, y: w.home.y, path: [], dir: w.dir ?? "s", anim: "idle", f: i % 3, ft: 0, wait: 20 + i * 9, seed: i * 31 + 7 }; });
  }, [cast]);

  const walkTo = (to: Pt, talk: Live | null = null) => {
    const m = me.current!;
    goal.current = talk;
    const path = findPath({ x: Math.round(m.x), y: Math.round(m.y) }, to);
    if (hint) { setHint(false); try { localStorage.setItem(HINT_KEY, "visto"); } catch { /* ok */ } }
    if (reduced && path.length) { const end = path[path.length - 1]; m.x = end.x; m.y = end.y; m.path = []; }
    else m.path = path;
    if (!m.path.length) arrive();
  };
  const arrive = () => {
    const t = goal.current, m = me.current!;
    if (!t) return;
    if (Math.hypot(t.x - m.x, t.y - m.y) < 2.2) { goal.current = null; m.dir = dirOf(t.x - m.x, t.y - m.y); t.w.onTalk?.(); }
  };

  useEffect(() => {
    const cv = ref.current, box = wrap.current;
    if (!cv || !box) return;
    const ctx = cv.getContext("2d")!;
    const G = ground(), P = props(), M = mini();
    let raf = 0, alive = true, last = performance.now(), visible = true, saveT = 0, zoom = 1, vw = 0, vh = 0, dpr = 1;
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      vw = box.clientWidth; vh = Math.round(Math.min(560, Math.max(340, window.innerHeight * 0.58)));
      zoom = Math.max(1, Math.round((vw / 330) * 2) / 2);
      cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
      cv.style.width = vw + "px"; cv.style.height = vh + "px";
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(box);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(cv);
    let region = "";
    const cam = () => {
      const m = me.current!, [sx, sy] = toScreen(m.x, m.y), w = vw / zoom, h = vh / zoom;
      return { x: Math.max(0, Math.min(GW - w, sx - w / 2)), y: Math.max(0, Math.min(GH - h, sy - h / 2 - 10)), w, h };
    };
    (box as HTMLDivElement & { _cam?: typeof cam; _zoom?: () => number })._cam = cam;
    (box as HTMLDivElement & { _zoom?: () => number })._zoom = () => zoom;

    const advance = (l: Live, dt: number, speed: number) => {
      l.ft += dt;
      if (l.ft >= FRAME_MS[l.anim]) { l.ft = 0; l.f = (l.f + 1) % FRAMES[l.anim]; }
      if (!l.path.length) { if (l.anim === "walk") { l.anim = "idle"; l.f = 0; return true; } return false; }
      const t = l.path[0], dx = t.x - l.x, dy = t.y - l.y, d = Math.hypot(dx, dy), sp = speed * dt / 1000;
      if (d <= sp) { l.x = t.x; l.y = t.y; l.path.shift(); }
      else { l.x += (dx / d) * sp; l.y += (dy / d) * sp; }
      if (d > 0.01) l.dir = dirOf(dx, dy);
      if (l.anim !== "walk") { l.anim = "walk"; l.f = 0; }
      return false;
    };
    const step = (dt: number) => {
      const m = me.current!;
      // teclado: direção na tela convertida para a grade isométrica
      const k = keys.current;
      const sx = (k.has("right") ? 1 : 0) - (k.has("left") ? 1 : 0), sy = (k.has("down") ? 1 : 0) - (k.has("up") ? 1 : 0);
      if (sx || sy) {
        m.path = []; goal.current = null;
        const gx = (sx + sy) / 2, gy = (sy - sx) / 2, n = Math.hypot(gx, gy) || 1, sp = SPEED * dt / 1000;
        const nx = m.x + (gx / n) * sp, ny = m.y + (gy / n) * sp;
        if (!blockedAt(Math.round(nx), Math.round(ny))) { m.x = nx; m.y = ny; }
        else if (!blockedAt(Math.round(nx), Math.round(m.y))) m.x = nx;
        else if (!blockedAt(Math.round(m.x), Math.round(ny))) m.y = ny;
        m.dir = dirOf(gx, gy);
        if (m.anim !== "walk") { m.anim = "walk"; m.f = 0; }
        m.ft += dt; if (m.ft >= FRAME_MS.walk) { m.ft = 0; m.f = (m.f + 1) % FRAMES.walk; }
      } else if (advance(m, dt, SPEED)) arrive();
      for (const l of others.current) {
        advance(l, dt, 1.1);
        if (!l.w.roam || reduced || l.path.length || --l.wait > 0) continue;
        const nx = Math.round(l.w.home.x + (rnd(l.seed++) - 0.5) * 2 * l.w.roam), ny = Math.round(l.w.home.y + (rnd(l.seed++) - 0.5) * 2 * l.w.roam);
        if (!blockedAt(nx, ny)) l.path = [{ x: nx, y: ny }];
        l.wait = 60 + Math.floor(rnd(l.seed++) * 120);
      }
      const r = regionAt(Math.round(m.x), Math.round(m.y)).id;
      if (r !== region) { region = r; setPlace(p => ({ id: r, n: p.n + 1 })); }
    };
    const draw = () => {
      const v = cam();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#0a0e1c"; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = false;
      const s = zoom * dpr;
      ctx.setTransform(s, 0, 0, s, -Math.round(v.x * s), -Math.round(v.y * s));
      ctx.drawImage(G, Math.floor(v.x), Math.floor(v.y), Math.ceil(v.w) + 2, Math.ceil(v.h) + 2, Math.floor(v.x), Math.floor(v.y), Math.ceil(v.w) + 2, Math.ceil(v.h) + 2);
      const on = (sx: number, sy: number) => sx > v.x - 60 && sx < v.x + v.w + 60 && sy > v.y - 20 && sy < v.y + v.h + 90;
      const list: { d: number; fn: () => void }[] = [];
      // o que fica na frente do personagem e perto dele fica meio transparente, para você não sumir atrás de árvores
      const mm = me.current!, [px, py] = toScreen(mm.x, mm.y), pd = mm.x + mm.y;
      for (const p of P) {
        const [sx, sy] = toScreen(p.x, p.y);
        if (!on(sx, sy)) continue;
        const front = p.x + p.y > pd && Math.abs(sx - px) < 26 && sy - py < 40 && sy - py > -4;
        list.push({ d: p.x + p.y, fn: () => { if (front) ctx.globalAlpha = 0.45; ctx.drawImage(p.c, Math.round(sx - p.foot[0]), Math.round(sy + TH / 2 - p.foot[1])); ctx.globalAlpha = 1; } });
      }
      const all = [me.current!, ...others.current];
      for (const l of all) {
        const [sx, sy] = toScreen(l.x, l.y);
        if (!on(sx, sy)) continue;
        const fr = framesOf(l.w, l.dir, l.anim)[l.f % FRAMES[l.anim]];
        list.push({ d: l.x + l.y + 0.01, fn: () => ctx.drawImage(fr, Math.round(sx - fr.width / 2), Math.round(sy + TH / 2 + 4 - fr.height)) });
      }
      // destino do toque: um anel dourado no chão
      const end = me.current!.path.at(-1);
      if (end) { const [ex, ey] = toScreen(end.x, end.y); list.push({ d: end.x + end.y - 0.5, fn: () => { ctx.strokeStyle = "#f3d48b"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(ex, ey + TH / 2, 9, 4.5, 0, 0, Math.PI * 2); ctx.stroke(); } }); }
      list.sort((a, b) => a.d - b.d).forEach(x => x.fn());
      const bob = reduced ? 0 : Math.round(Math.sin(performance.now() / 260) * 1.5);
      for (const l of others.current) if (l.w.mark) {
        const [sx, sy] = toScreen(l.x, l.y), fr = framesOf(l.w, l.dir, l.anim)[0];
        if (on(sx, sy)) drawMark(ctx, l.w.mark, sx, sy + TH / 2 + 4 - fr.height + 6 + bob);
      }
      // minimapa
      const mc = miniRef.current?.getContext("2d");
      if (mc) {
        mc.imageSmoothingEnabled = false;
        mc.drawImage(M, 0, 0);
        for (const l of others.current) if (l.w.mark) { mc.fillStyle = "#f3d48b"; mc.fillRect(Math.round(l.x) - 1, Math.round(l.y) - 1, 3, 3); }
        mc.fillStyle = "#ffffff"; mc.fillRect(Math.round(me.current!.x) - 1, Math.round(me.current!.y) - 1, 3, 3);
      }
    };
    const loop = (t: number) => {
      if (!alive) return;
      const dt = Math.min(80, t - last); last = t;
      if (visible && document.visibilityState === "visible") { step(dt); draw(); }
      saveT += dt;
      if (saveT > 2000) { saveT = 0; try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(me.current!.x), y: Math.round(me.current!.y) })); } catch { /* ok */ } }
      raf = requestAnimationFrame(loop);
    };
    draw();
    raf = requestAnimationFrame(loop);
    return () => {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(me.current!.x), y: Math.round(me.current!.y) })); } catch { /* ok */ }
    };
  }, [reduced]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Toque: num personagem perto do toque, vai até ele e fala; no chão, anda até lá. */
  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = wrap.current as (HTMLDivElement & { _cam?: () => { x: number; y: number }; _zoom?: () => number }) | null;
    if (!box?._cam || !box._zoom) return;
    const r = e.currentTarget.getBoundingClientRect(), v = box._cam(), z = box._zoom();
    const wx = v.x + (e.clientX - r.left) / z, wy = v.y + (e.clientY - r.top) / z;
    let best: Live | null = null, bd = 20;
    for (const l of others.current) {
      if (!l.w.onTalk) continue;
      const [sx, sy] = toScreen(l.x, l.y), d = Math.hypot(wx - sx, wy - (sy - 12));
      if (d < bd) { bd = d; best = l; }
    }
    if (best) return walkTo({ x: Math.round(best.x), y: Math.round(best.y) + 1 }, best);
    const g = toGrid(wx, wy);
    walkTo({ x: Math.round(g.x), y: Math.round(g.y) });
  };
  const tapMini = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // o minimapa está girado 45° (como o mundo isométrico): desfaz o giro a partir do centro
    const r = e.currentTarget.getBoundingClientRect(), el = e.currentTarget;
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), k = Math.SQRT1_2;
    const u = dx * k + dy * k, v = -dx * k + dy * k, size = el.offsetWidth * 0.72;
    walkTo({ x: Math.round((u / size + 0.5) * WORLD), y: Math.round((v / size + 0.5) * WORLD) });
  };
  const KEY: Record<string, string> = { ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down", ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };
  const onKey = (e: React.KeyboardEvent, down: boolean) => {
    const k = KEY[e.key];
    if (k) { e.preventDefault(); if (down) keys.current.add(k); else keys.current.delete(k); return; }
    if (down && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      const m = me.current!;
      const near = others.current.filter(l => l.w.onTalk).map(l => ({ l, d: Math.hypot(l.x - m.x, l.y - m.y) })).sort((a, b) => a.d - b.d)[0];
      if (near && near.d < 2.5) near.l.w.onTalk!();
    }
  };
  const talkTo = (id: string) => { const l = others.current.find(x => x.w.id === id); if (l) walkTo({ x: Math.round(l.x), y: Math.round(l.y) + 1 }, l); };
  // botões: quem tem "!" ou "?" (em qualquer região) e os mentores da região onde você está
  const spots = useMemo(() => npcSpots(), []);
  const marked = cast.filter(w => w.mark || (spots[w.id] && regionAt(spots[w.id].x, spots[w.id].y).id === place.id));
  const placeName = names[place.id] ?? "";

  return (
    <section aria-labelledby="mundo-t" className="world-open">
      <h2 id="mundo-t" className="sec-t" style={{ margin: "18px 0 8px" }}>Mundo</h2>
      <div ref={wrap} className="world-box">
        <canvas ref={ref} tabIndex={0} onPointerDown={tap} onKeyDown={e => onKey(e, true)} onKeyUp={e => onKey(e, false)} onBlur={() => keys.current.clear()}
          role="application" aria-roledescription="mapa para andar" aria-label={`Mundo aberto. Você está em ${placeName}. Toque no chão para andar ou use as setas; Enter fala com quem está perto. Os botões abaixo levam até quem tem algo para você.`} />
        <span className="world-place" key={place.n} aria-live="polite">{placeName}</span>
        <canvas ref={miniRef} className="world-mini" width={WORLD} height={WORLD} onPointerDown={tapMini} aria-label="Minimapa: toque para ir até lá" role="img" />
        {hint && <p className="world-hint">Toque no chão para andar. Toque num NPC para ir até ele e conversar.</p>}
      </div>
      <div className="iso-cap" style={{ marginTop: 8 }}>
        {marked.map(w => <button key={w.id} type="button" className={`chip ${w.mark ? "sel" : ""}`} onClick={() => talkTo(w.id)}>{w.mark && <b aria-hidden>{w.mark}</b>}Ir até {w.label}</button>)}
        {place.id !== "campo" && <button type="button" className="chip" onClick={() => walkTo(WORLD_START)}>Voltar ao Campo de Treino</button>}
      </div>
    </section>
  );
}
