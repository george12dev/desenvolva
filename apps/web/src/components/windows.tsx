"use client";
/* Janelas do personagem, como nos RPGs clássicos: uma barra fixa de atalhos (sempre no mesmo lugar, em qualquer
   página) abre UMA janela por vez, por cima da página. Fechar: o X, a tecla Esc ou tocar de novo no mesmo botão.
   No computador, Alt + letra (no Mac, Option + letra) abre e fecha. `?win=` guarda a janela aberta (links diretos). */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { EquipmentPanel } from "./equipment";
import { BagPanel } from "./bag";
import { PocketKit } from "./kit";
import { Bestiary } from "./bestiary";
import { WorldPanel } from "./world";
import { JourneyView } from "./journey-view";
import { GuideScene } from "./scenes";
import { GuideCard, QuestLog, useGuide } from "./guide";
import { useApp } from "./app-context";
import { shownWindows } from "@desenvolva/shared";
import { Icon } from "./ui";
import { Mark, useMarks, useSeeWhile } from "./marks";
import type { MarkPlace } from "@desenvolva/shared";

/** Janelas que têm sinal próprio "!" (o Mapa usa o dos mentores). */
const WIN_MARK: Partial<Record<WinId, MarkPlace>> = { mochila: "mochila", equipamento: "equipamento" };

export const WINDOWS = [
  { id: "mochila", label: "Mochila", icon: "bag", key: "E", hint: "Pergaminhos, itens, cartas e lembranças" },
  { id: "equipamento", label: "Equipar", icon: "user", key: "Q", hint: "O que o personagem veste e segura" },
  { id: "habilidades", label: "Kit de bolso", icon: "star", key: "K", hint: "Técnicas para antes, na hora e depois de uma situação difícil" },
  { id: "bestiario", label: "Bestiário", icon: "eye", key: "B", hint: "Padrões de pensamento que você já encontrou" },
  { id: "missoes", label: "Missões", icon: "trophy", key: "U", hint: "Campo de Treino, mentores e chefes" },
  { id: "mapa", label: "Mapa", icon: "map", key: "M", hint: "Com quem falar agora, o diário de missões e as regiões" }
] as const;
export type WinId = (typeof WINDOWS)[number]["id"];
export const WIN_BY_ID = Object.fromEntries(WINDOWS.map(w => [w.id, w])) as Record<WinId, (typeof WINDOWS)[number]>;
export const isWin = (s: string | null | undefined): s is WinId => !!s && s in WIN_BY_ID;

function Body({ id }: { id: WinId }): ReactNode {
  switch (id) {
    case "mochila": return <BagPanel />;
    case "equipamento": return <EquipmentPanel />;
    case "habilidades": return <PocketKit />;
    case "bestiario": return <Bestiary />;
    case "missoes": return <WorldPanel />;
    case "mapa": return <MapWindow />;
  }
}

/** Mapa: o centro da jornada. Quem tem algo para você (com "!" ou "?"), onde ele está e o diário de missões.
    As regiões, os níveis e as conquistas ficam recolhidos embaixo. */
function MapWindow() {
  return (
    <>
      <GuideCard />
      <GuideScene />
      <QuestLog compact />
      <details className="more" style={{ marginTop: 18 }}>
        <summary>Regiões, níveis e conquistas</summary>
        <JourneyView />
      </details>
    </>
  );
}

interface WinCtx { open: WinId | null; toggle: (id: WinId) => void; show: (id: WinId) => void; close: () => void }
const C = createContext<WinCtx>({ open: null, toggle: () => {}, show: () => {}, close: () => {} });
export const useWindows = () => useContext(C);

const setUrl = (w: WinId | null) => {
  const u = new URL(location.href);
  if (w) u.searchParams.set("win", w); else u.searchParams.delete("win");
  history.replaceState(history.state, "", u);
};
/** Texto do atalho: "⌥ E" no Mac, "Alt+E" nos outros. */
export function useKeyLabel() {
  const [mac, setMac] = useState(false);
  useEffect(() => { setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)); }, []);
  return (k: string) => (mac ? `⌥ ${k}` : `Alt+${k}`);
}

/** Guarda a janela aberta e liga os atalhos de teclado. Fica no Shell: vale em todas as páginas. */
export function WindowsProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [open, setOpen] = useState<WinId | null>(null);
  const path = usePathname();
  // lê ?win= ao entrar em cada página (links como /jornada/?win=habilidades)
  useEffect(() => {
    const w = new URLSearchParams(location.search).get("win");
    setOpen(enabled && isWin(w) ? w : null);
  }, [path, enabled]);
  const show = useCallback((id: WinId) => { setOpen(id); setUrl(id); }, []);
  const close = useCallback(() => { setOpen(null); setUrl(null); }, []);
  const toggle = useCallback((id: WinId) => setOpen(cur => { const n = cur === id ? null : id; setUrl(n); return n; }), []);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      // uma folha (diálogo) ou o tour por cima: eles cuidam do teclado
      if (document.querySelector(".scrim, .tour-mask")) return;
      if (e.key === "Escape" && !typing) { setOpen(cur => { if (cur) setUrl(null); return null; }); return; }
      if (!e.altKey || e.ctrlKey || e.metaKey || typing) return;
      const w = WINDOWS.find(x => e.code === `Key${x.key}`);
      if (!w) return;
      e.preventDefault(); toggle(w.id);
    };
    // captura: roda antes do Esc que fecha a folha, então ainda dá para ver se havia uma folha aberta
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [enabled, toggle]);

  const value = useMemo(() => ({ open: enabled ? open : null, toggle, show, close }), [enabled, open, toggle, show, close]);
  return <C.Provider value={value}>{children}{enabled && <><WindowFrame /><Hotbar /></>}</C.Provider>;
}

/** A janela aberta: barra de título com ícone, nome, atalho e um X bem visível. Não bloqueia a página. */
function WindowFrame() {
  const { open, close } = useWindows();
  const ref = useRef<HTMLElement>(null);
  const keyLabel = useKeyLabel();
  useEffect(() => {
    if (!open) return;
    const back = document.activeElement as HTMLElement | null;
    ref.current?.focus({ preventScroll: true });
    return () => {
      // o foco volta para o botão da barra, se ele estiver na tela; senão para onde estava
      const btn = document.querySelector<HTMLElement>(`#hot-${open}`);
      requestAnimationFrame(() => (btn && btn.offsetParent !== null ? btn : back && document.contains(back) ? back : null)?.focus({ preventScroll: true }));
    };
  }, [open]);
  if (!open) return null;
  const w = WIN_BY_ID[open];
  return (
    <>
    <SeeWin id={open} />
    <section ref={ref} className="rowin fade-in" role="region" aria-label={`Janela ${w.label}`} tabIndex={-1} data-win={open}>
      <header className="rowin-bar">
        <Icon n={w.icon} />
        <h2 id="rowin-title">{w.label}</h2>
        <kbd className="rowin-key" aria-hidden>{keyLabel(w.key)}</kbd>
        <button type="button" className="rowin-x" onClick={close} aria-label={`Fechar janela ${w.label}`} title="Fechar (Esc)"><Icon n="x" /><span>Fechar</span></button>
      </header>
      <div className="rowin-body" key={open}><Body id={open} /></div>
    </section>
    </>
  );
}
function SeeWin({ id }: { id: WinId }) { useSeeWhile(WIN_MARK[id] ?? null, true); return null; }

const HINT_KEY = "desenvolva.janelas.dica";
/** Barra fixa de atalhos, como a de um RPG: sempre no mesmo lugar. Na primeira vez, uma dica explica como usar. */
function Hotbar() {
  const { open, toggle } = useWindows();
  const { state } = useApp();
  const { marks, mem, setAllWindows } = useGuide();
  const shown = shownWindows(state, mem);
  const list = WINDOWS.filter(w => shown.includes(w.id) || open === w.id);
  const more = list.length < WINDOWS.length;
  const mark = Object.values(marks).includes("?") ? "?" : Object.values(marks).length ? "!" : null;
  const { on } = useMarks();
  const has = (id: WinId) => open !== id && !!WIN_MARK[id] && on.has(WIN_MARK[id]!);
  const hiddenMark = WINDOWS.some(w => !list.includes(w) && has(w.id));
  const keyLabel = useKeyLabel();
  const [hint, setHint] = useState(false);
  useEffect(() => { try { setHint(!localStorage.getItem(HINT_KEY)); } catch { setHint(false); } }, []);
  const done = () => { setHint(false); try { localStorage.setItem(HINT_KEY, "1"); } catch { /* vale só nesta visita */ } };
  return (
    <div className="hotbar-wrap">
      {hint && (
        <div className="hotbar-hint" role="note" aria-label="Dica das janelas">
          <p><b>Estas são as suas janelas.</b> Toque num ícone para abrir. Para fechar, toque nele de novo, no X ou aperte Esc. As outras aparecem quando um mentor apresentar.</p>
          <p className="xs mut">No computador: {keyLabel("letra")} (a letra aparece em cada botão).</p>
          <button type="button" className="btn sm pri" onClick={done}>Entendi</button>
        </div>
      )}
      <nav className="hotbar" data-tour="hotbar" aria-label="Janelas do personagem" style={{ gridTemplateColumns: `repeat(${list.length + (more ? 1 : 0)},minmax(0,1fr))`, width: `min(${Math.round((list.length + (more ? 1 : 0)) * 94)}px,100%)` }}>
        {list.map(w => (
          <button key={w.id} id={`hot-${w.id}`} type="button" className={open === w.id ? "on" : ""} aria-pressed={open === w.id}
            aria-keyshortcuts={`Alt+${w.key}`} title={`${w.label}: ${w.hint} (${keyLabel(w.key)})`} onClick={() => { toggle(w.id); if (hint) done(); }}>
            <Icon n={w.icon} /><span className="hl">{w.label}</span><kbd aria-hidden>{w.key}</kbd>
            {has(w.id) && <Mark place={WIN_MARK[w.id]!} />}
            {w.id === "mapa" && mark && <span className={`hot-mark ${mark === "?" ? "q" : ""}`} aria-label={mark === "?" ? "recompensa para receber" : "um mentor tem algo para você"}>{mark}</span>}
          </button>
        ))}
        {more && <button type="button" id="hot-todas" title="As outras janelas aparecem quando um mentor apresentar cada uma. Toque para mostrar todas agora." onClick={() => setAllWindows(true)}>
          <Icon n="plus" /><span className="hl">Todas</span>
          {hiddenMark && <span className="hot-mark calm" role="img" aria-label="uma janela escondida tem algo para você">!</span>}
        </button>}
      </nav>
    </div>
  );
}

/** Grade grande com as janelas e o que cada uma tem (Jornada). Abre a mesma janela da barra. */
export function WindowLauncher() {
  const { open, toggle } = useWindows();
  const keyLabel = useKeyLabel();
  return (
    <section aria-labelledby="launch-t" style={{ marginTop: 18 }}>
      <h2 id="launch-t" className="sec-t" style={{ margin: "0 0 4px" }}>Janelas</h2>
      <p className="xs mut" style={{ margin: "0 0 10px" }}>As mesmas da barra de baixo. Abrem por cima da página, uma por vez.</p>
      <div className="launcher">
        {WINDOWS.map(w => (
          <button key={w.id} type="button" className={`li ${open === w.id ? "sel" : ""}`} aria-pressed={open === w.id} onClick={() => toggle(w.id)}>
            <span className="ic"><Icon n={w.icon} /></span>
            <div className="tx"><b>{w.label}</b><span>{w.hint}</span></div>
            <kbd className="dim xs" aria-hidden>{keyLabel(w.key)}</kbd>
          </button>
        ))}
      </div>
    </section>
  );
}
