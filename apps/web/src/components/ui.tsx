"use client";
import type { ReactNode } from "react";
import type { Skill, SkillId, XpTx } from "@desenvolva/shared";

export { Icon } from "@desenvolva/kit";
import { Icon } from "@desenvolva/kit";

export function SkillIcon({ skill, size = 38 }: { skill?: Skill; size?: number }) {
  if (!skill) return null;
  return <span className="ic" style={{ width: size, height: size, background: skill.color + "1f", color: skill.color }}><Icon n={skill.icon} /></span>;
}

export const DIFF: Record<number, string> = { 1: "Leve", 2: "Moderada", 3: "Intensa" };
export function Diff({ d }: { d: number }) {
  return <span className="diff" role="img" aria-label={`Dificuldade ${DIFF[d]}`}>{[1, 2, 3].map(i => <i key={i} className={i <= d ? "on" : ""} />)}</span>;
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
