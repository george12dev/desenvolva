"use client";
/* Janelas do personagem, como nos RPGs clássicos: uma barra de botões abre uma janela por vez
   (menos coisa na tela de uma vez). No computador, Alt + letra abre a janela. */
import { useEffect, useRef, useState, type KeyboardEvent as RKE, type ReactNode } from "react";
import { EquipmentPanel } from "./equipment";
import { BagPanel } from "./bag";
import { SkillTree } from "./skill-tree";
import { Bestiary } from "./bestiary";
import { WorldPanel } from "./world";
import { JourneyView } from "./journey-view";
import { Icon } from "./ui";

export const WINDOWS = [
  { id: "mochila", label: "Mochila", icon: "bag", key: "E" },
  { id: "equipamento", label: "Equipar", icon: "user", key: "Q" },
  { id: "habilidades", label: "Habilidades", icon: "star", key: "S" },
  { id: "bestiario", label: "Bestiário", icon: "eye", key: "B" },
  { id: "missoes", label: "Missões", icon: "trophy", key: "U" },
  { id: "mapa", label: "Mapa", icon: "map", key: "M" }
] as const;
export type WinId = (typeof WINDOWS)[number]["id"];

function Body({ id }: { id: WinId }): ReactNode {
  switch (id) {
    case "mochila": return <BagPanel />;
    case "equipamento": return <EquipmentPanel />;
    case "habilidades": return <SkillTree />;
    case "bestiario": return <Bestiary />;
    case "missoes": return <WorldPanel />;
    case "mapa": return <><h2 className="sec-t">Mapa e regiões</h2><JourneyView /></>;
  }
}

/** Janela aberta guardada em ?win= (links diretos como /evolucao/?tab=personagem&win=habilidades). */
function useWin() {
  const [win, setWin] = useState<WinId>("mochila");
  useEffect(() => {
    const w = new URLSearchParams(location.search).get("win");
    if (w && WINDOWS.some(x => x.id === w)) setWin(w as WinId);
  }, []);
  const change = (w: WinId) => {
    setWin(w);
    const u = new URL(location.href); u.searchParams.set("win", w); history.replaceState(null, "", u);
  };
  return [win, change] as const;
}

export function CharacterWindows() {
  const [win, setWin] = useWin();
  const bar = useRef<HTMLDivElement>(null);
  const focus = (id: string) => requestAnimationFrame(() => bar.current?.querySelector<HTMLButtonElement>(`#win-tab-${id}`)?.focus());
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const w = WINDOWS.find(x => e.code === `Key${x.key}`);
      if (!w) return;
      e.preventDefault(); setWin(w.id); focus(w.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const arrows = (e: RKE) => {
    const i = WINDOWS.findIndex(x => x.id === win);
    const n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? WINDOWS.length - 1 : null;
    if (n === null) return;
    e.preventDefault();
    const next = WINDOWS[(n + WINDOWS.length) % WINDOWS.length].id;
    setWin(next); focus(next);
  };
  return (
    <>
      <div className="winbar" role="tablist" aria-label="Janelas do personagem" ref={bar} onKeyDown={arrows}>
        {WINDOWS.map(w => (
          <button key={w.id} id={`win-tab-${w.id}`} role="tab" type="button" aria-selected={win === w.id} aria-controls={`win-panel-${w.id}`} tabIndex={win === w.id ? 0 : -1}
            className={win === w.id ? "on" : ""} onClick={() => setWin(w.id)} aria-keyshortcuts={`Alt+${w.key}`}>
            <Icon n={w.icon} /><span>{w.label}</span><kbd aria-hidden>Alt+{w.key}</kbd>
          </button>
        ))}
      </div>
      <div key={win} className="fade-in winbody" role="tabpanel" id={`win-panel-${win}`} aria-labelledby={`win-tab-${win}`}>
        <Body id={win} />
      </div>
    </>
  );
}
