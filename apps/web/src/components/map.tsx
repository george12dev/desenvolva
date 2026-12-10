"use client";
/* Mapa da jornada: paisagem noturna com trilha luminosa até as regiões abertas. */
import type { KeyboardEvent, MouseEvent } from "react";
import type { Region } from "@desenvolva/shared";

const P: Record<string, [number, number]> = { floresta: [92, 482], vale: [282, 408], montanhas: [104, 312], jardim: [290, 222], templo: [118, 138], horizonte: [258, 58] };
const PATH = "M92 482 C190 486 276 452 282 408 S120 356 104 312 S280 262 290 222 S130 180 118 138 S226 80 258 58";
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function rng(seed: number) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

function svg(regions: Region[], open: Record<string, boolean>) {
  let reach = 0;
  regions.forEach((g, i) => { if (open[g.id]) reach = i; });
  const r = rng(7);
  const stars = Array.from({ length: 60 }, () => `<circle cx="${(r() * 400).toFixed(1)}" cy="${(r() * 300).toFixed(1)}" r="${(r() * 1.1 + 0.3).toFixed(2)}" fill="#fff" opacity="${(r() * 0.6 + 0.2).toFixed(2)}"/>`).join("");
  const trees = (x: number, y: number, n: number) => Array.from({ length: n }, (_, i) => { const tx = x + i * 16 - n * 8, ty = y + (i % 2) * 8, h = 26 + (i % 3) * 8; return `<path d="M${tx} ${ty - h}l-9 ${h}h18z" fill="#13253a"/><path d="M${tx} ${ty - h}l9 ${h}h-9z" fill="#0d1b2c"/>`; }).join("");
  const off = 100 - (reach / Math.max(1, regions.length - 1)) * 100;
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1f44"/><stop offset=".45" stop-color="#121733"/><stop offset="1" stop-color="#0a0e1c"/></linearGradient>
  <radialGradient id="dawn" cx=".65" cy=".02" r=".55"><stop offset="0" stop-color="#e7c67e" stop-opacity=".55"/><stop offset="1" stop-color="#e7c67e" stop-opacity="0"/></radialGradient>
  <radialGradient id="nodeG"><stop offset="0" stop-color="#f3d48b"/><stop offset="1" stop-color="#c9a258"/></radialGradient><filter id="glow"><feGaussianBlur stdDeviation="3"/></filter></defs>
  <rect width="400" height="540" fill="url(#sky)"/><rect width="400" height="300" fill="url(#dawn)" opacity="${open.horizonte ? 1 : 0.35}"/>${stars}
  <circle cx="64" cy="64" r="18" fill="#e9ecf5" opacity=".85"/><circle cx="71" cy="58" r="16" fill="#1b1f44"/>
  <path d="M0 250 L60 190 L110 230 L170 160 L230 220 L290 170 L350 215 L400 185 V540 H0z" fill="#161c3a"/>
  <path d="M0 330 L50 290 L95 320 L104 312 L150 255 L205 318 L260 290 L320 330 L400 300 V540 H0z" fill="#121834"/>
  <path d="M150 255 L162 270 L140 272z" fill="#e9ecf5" opacity=".25"/>
  <path d="M0 420 C80 395 160 430 240 410 S360 380 400 395 V540 H0z" fill="#0e1429"/>
  <path d="M210 430 C250 418 300 440 340 425 S390 410 400 415" stroke="#2a4a7a" stroke-width="6" fill="none" opacity=".7"/>
  ${trees(70, 520, 8)}${trees(330, 530, 4)}
  <g opacity=".8" fill="#1f2850"><rect x="92" y="114" width="52" height="5" rx="1"/><rect x="96" y="119" width="5" height="26"/><rect x="110" y="119" width="5" height="26"/><rect x="124" y="119" width="5" height="26"/><rect x="137" y="119" width="5" height="26"/><path d="M90 114 L118 100 L146 114z"/></g>
  ${[0, 1, 2, 3, 4].map(i => `<circle cx="${270 + i * 10}" cy="${246 + (i % 2) * 6}" r="3.5" fill="${["#e0a3b8", "#a08ce6", "#d9b56a"][i % 3]}" opacity=".7"/>`).join("")}
  <path d="${PATH}" fill="none" stroke="#2c3560" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>
  <path d="${PATH}" pathLength="100" fill="none" stroke="#e7c67e" stroke-width="3" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="${off}" filter="url(#glow)" opacity=".7"/>
  <path d="${PATH}" pathLength="100" fill="none" stroke="#f3d48b" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="100" stroke-dashoffset="${off}"/>
  ${regions.map((g, i) => {
    const [x, y] = P[g.id] ?? [200, 270 - i * 40]; const on = open[g.id]; const left = x > 200;
    return `<g class="node ${on ? "" : "locked"}" tabindex="0" role="button" aria-label="${esc(g.name)}${on ? "" : " (ainda não explorada)"}" data-region="${esc(g.id)}">
      ${on ? `<circle cx="${x}" cy="${y}" r="20" fill="#e7c67e" opacity=".22" filter="url(#glow)"/>` : ""}
      <circle class="halo" cx="${x}" cy="${y}" r="15" fill="${on ? "url(#nodeG)" : "#1d2442"}" stroke="${on ? "#fff6" : "#3a4470"}" stroke-width="1.5"/>
      <text x="${x}" y="${y + 4.5}" text-anchor="middle" style="font-family:Sora;font-size:13px;font-weight:600;fill:${on ? "#1a1405" : "#7d86a6"};stroke:none">${i + 1}</text>
      <text x="${left ? x - 22 : x + 22}" y="${y + 4}" text-anchor="${left ? "end" : "start"}">${esc(g.name)}</text></g>`;
  }).join("")}`;
}

export function JourneyMap({ regions, open, onSelect }: { regions: Region[]; open: Record<string, boolean>; onSelect: (id: string) => void }) {
  const pick = (e: MouseEvent | KeyboardEvent) => {
    const g = (e.target as Element).closest("[data-region]");
    if (g) { e.preventDefault(); onSelect(g.getAttribute("data-region")!); }
  };
  return (
    <div className="map fade-in" onClick={pick} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") pick(e); }}>
      <svg viewBox="0 0 400 540" role="group" aria-label="Mapa da jornada com seis regiões" dangerouslySetInnerHTML={{ __html: svg(regions, open) }} />
    </div>
  );
}
