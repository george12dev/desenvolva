"use client";
/* Tour guiado: destaca partes da interface, uma por vez. Pode pular e rever pelo Perfil. */
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useApp } from "./app-context";

const STEPS: { sel?: string; title: string; text: string }[] = [
  { title: "Boas-vindas à jornada", text: "Um tour rápido, em 9 passos, pelo que dá para fazer aqui. Você pode pular quando quiser." },
  { sel: "[data-tour=level]", title: "Seu nível e seu XP", text: "Você ganha XP por participar, experimentar e refletir. Nunca por sentir menos ansiedade, e nada é perdido em dias sem prática." },
  { sel: "[data-tour=mission]", title: "Missão sugerida", text: "Uma sugestão por vez, baseada nas suas prioridades. Fazer, trocar ou deixar para depois são escolhas igualmente válidas." },
  { sel: "[data-tour=paths]", title: "Seus seis caminhos", text: "Os atributos mostram onde você tem praticado. São indicadores lúdicos, não medidas clínicas." },
  { sel: "[data-tour=nav-treinar]", title: "Treinar", text: "Missões, desafios graduais, práticas de mindfulness com timer, o Inventário de Valor e o diário." },
  { sel: "[data-tour=nav-laboratorio]", title: "Laboratório", text: "Transforme um medo numa pergunta e teste na vida real, separando o que você observou do que interpretou." },
  { sel: "[data-tour=nav-jornada]", title: "Jornada", text: "O mapa com seis regiões, os níveis e as conquistas. Explore em qualquer ordem." },
  { sel: "[data-tour=nav-biblioteca]", title: "Biblioteca e Evolução", text: "Conteúdos curtos, estoicismo prático e seus livros. Em Evolução, gráficos e o recurso Previsão x Realidade." },
  { sel: "[data-tour=profile]", title: "Perfil", text: "Prioridades, dificuldade, valores de XP, exportar ou excluir dados e rever este tour." }
];

export function Tour() {
  const { setTourOn, savePrefs } = useApp();
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = STEPS[i];

  const measure = useCallback(() => {
    const el = step.sel ? (Array.from(document.querySelectorAll(step.sel)).find(e => (e as HTMLElement).offsetParent !== null) as HTMLElement | undefined) : undefined;
    setRect(el ? el.getBoundingClientRect() : null);
  }, [step.sel]);

  useLayoutEffect(() => {
    const el = step.sel ? (Array.from(document.querySelectorAll(step.sel)).find(e => (e as HTMLElement).offsetParent !== null) as HTMLElement | undefined) : undefined;
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight - 90) el.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    measure();
    const t = setTimeout(measure, 400);
    return () => clearTimeout(t);
  }, [i, step.sel, measure]);

  useEffect(() => {
    window.addEventListener("resize", measure); window.addEventListener("scroll", measure, true);
    return () => { window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [measure]);

  const finish = () => { setTourOn(false); savePrefs({ tourDone: true }); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") finish(); if (e.key === "ArrowRight") setI(v => Math.min(STEPS.length - 1, v + 1)); if (e.key === "ArrowLeft") setI(v => Math.max(0, v - 1)); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  const pad = 6, W = Math.min(340, window.innerWidth - 32);
  let top = window.innerHeight / 2 - 110, left = window.innerWidth / 2 - W / 2;
  if (rect) {
    const below = rect.bottom + 14, above = rect.top - 14 - 220;
    top = below + 220 < window.innerHeight ? below : above > 10 ? above : Math.max(10, window.innerHeight - 240);
    left = Math.min(Math.max(16, rect.left + rect.width / 2 - W / 2), window.innerWidth - W - 16);
  }
  return (
    <>
      <div className="tour-mask" onClick={e => e.stopPropagation()} style={rect ? undefined : { background: "rgba(4,6,14,.72)" }} />
      {rect && <div className="tour-hole" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />}
      <div className="tour-card" role="dialog" aria-live="polite" aria-label="Tour guiado" style={{ top, left, width: W }}>
        <p className="xs mut">Passo {i + 1} de {STEPS.length}</p>
        <h3>{step.title}</h3>
        <p className="sm mut">{step.text}</p>
        <div className="tour-dots">{STEPS.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>
        <div className="row between">
          <button className="link" onClick={finish}>Pular tour</button>
          <div className="row" style={{ gap: 8 }}>
            {i > 0 && <button className="btn ghost sm" onClick={() => setI(i - 1)}>Voltar</button>}
            {i < STEPS.length - 1 ? <button className="btn pri sm" onClick={() => setI(i + 1)} autoFocus>Próximo</button> : <button className="btn pri sm" onClick={finish} autoFocus>Começar</button>}
          </div>
        </div>
      </div>
    </>
  );
}
