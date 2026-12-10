"use client";
/* Abas acessíveis: setas, Home e End mudam de aba; o painel é rotulado pela aba ativa
   e ganha um título (h2) só para leitores de tela, mantendo a hierarquia de títulos. */
import { useRef, type KeyboardEvent, type ReactNode } from "react";

export function Tabs<T extends string>({ value, onChange, items, label = "Seções" }: { value: T; onChange: (v: T) => void; items: [T, string][]; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const key = (e: KeyboardEvent) => {
    const i = items.findIndex(([k]) => k === value);
    const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : null;
    if (n === null) return;
    e.preventDefault();
    const next = items[(n + items.length) % items.length][0];
    onChange(next);
    requestAnimationFrame(() => ref.current?.querySelector<HTMLButtonElement>(`#tab-${next}`)?.focus());
  };
  return (
    <div className="tabs" role="tablist" aria-label={label} ref={ref} onKeyDown={key}>
      {items.map(([k, l]) => (
        <button key={k} id={`tab-${k}`} role="tab" type="button" aria-selected={value === k} aria-controls={`panel-${k}`} tabIndex={value === k ? 0 : -1}
          className={value === k ? "on" : ""} onClick={() => onChange(k)}>{l}</button>
      ))}
    </div>
  );
}

export function TabPanel({ tab, label, children }: { tab: string; label: string; children: ReactNode }) {
  return (
    <div className="fade-in" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
      <h2 className="sr-only">{label}</h2>
      {children}
    </div>
  );
}
