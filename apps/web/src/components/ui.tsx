"use client";
import type { ReactNode } from "react";
import type { Skill, SkillId, XpTx } from "@desenvolva/shared";

const P: Record<string, string> = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  flask: '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7.5 15h9"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-7M21 20H3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  wave: '<path d="M2 9c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1M2 15c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1"/>',
  leaf: '<path d="M5 19C5 10 11 5 20 5c0 9-5 15-14 15"/><path d="M5 19l8-8"/>',
  step: '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
  spark: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6.3 6.3l2.8 2.8M14.9 14.9l2.8 2.8M6.3 17.7l2.8-2.8M14.9 9.1l2.8-2.8"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  down: '<path d="M12 4v12M6 10l6 6 6-6M4 20h16"/>',
  upload: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
  shuffle: '<path d="M16 4h4v4M4 20 20 4M20 16v4h-4M15 15l5 5M4 4l5 5"/>',
  lifebuoy: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'
};

export function Icon({ n, className = "i" }: { n: string; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: P[n] ?? "" }} />;
}

export function SkillIcon({ skill, size = 38 }: { skill?: Skill; size?: number }) {
  if (!skill) return null;
  return <span className="ic" style={{ width: size, height: size, background: skill.color + "1f", color: skill.color }}><Icon n={skill.icon} /></span>;
}

export const DIFF: Record<number, string> = { 1: "Leve", 2: "Moderada", 3: "Intensa" };
export function Diff({ d }: { d: number }) {
  return <span className="diff" aria-label={`Dificuldade ${DIFF[d]}`}>{[1, 2, 3].map(i => <i key={i} className={i <= d ? "on" : ""} />)}</span>;
}

export function SkillChips({ ids, skills }: { ids: SkillId[]; skills: Record<string, Skill> }) {
  return <>{ids.map(s => skills[s] && <span key={s} className="chip"><span className="dot" style={{ background: skills[s].color }} />{skills[s].short}</span>)}</>;
}

export function Bar({ pct, color }: { pct: number; color?: string }) {
  return <div className="bar"><i style={{ width: `${Math.max(0, Math.min(100, pct))}%`, ...(color ? { background: color } : {}) }} /></div>;
}

export function Empty({ children }: { children: ReactNode }) { return <div className="empty">{children}</div>; }

export function PageHead({ title, sub }: { title: string; sub?: string }) {
  return <div className="page-h"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>;
}

/* datas */
const DAY = 864e5;
export const startOfDay = (ts: number) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const fmtD = (ts: number) => new Date(ts).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
export const ago = (ts: number) => {
  const d = Math.round((startOfDay(Date.now()) - startOfDay(ts)) / DAY);
  return d <= 0 ? "hoje" : d === 1 ? "ontem" : d < 7 ? `há ${d} dias` : fmtD(ts);
};
export const localKey = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

/* feed de atividades a partir das transações de XP */
const srcIcon: Record<string, string> = { act: "target", exp: "flask", mind: "wave", journal: "pen", inv: "leaf", read: "book", book: "book", note: "pen" };
export function feed(xp: XpTx[], n: number) {
  const out: XpTx[] = [];
  for (const t of [...xp].sort((a, b) => b.ts - a.ts)) {
    const last = out[out.length - 1];
    if (last && last.ref === t.ref && last.src === t.src && Math.abs(last.ts - t.ts) < 6e4) { last.amount += t.amount; continue; }
    if (out.length >= n) break;
    out.push({ ...t });
  }
  return out;
}
export function Feed({ items, skills }: { items: XpTx[]; skills: Record<string, Skill> }) {
  if (!items.length) return <Empty>Suas atividades aparecem aqui.</Empty>;
  return (
    <div className="list">
      {items.map(t => (
        <div className="li" key={t.id}>
          <span className="ic" style={{ color: skills[t.skills[0]]?.color ?? "var(--gold)" }}><Icon n={srcIcon[t.src] ?? "star"} /></span>
          <div className="tx"><b>{t.label}</b><span>{ago(t.ts)}</span></div>
          <span className="xp">+{t.amount}</span>
        </div>
      ))}
    </div>
  );
}
