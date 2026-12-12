"use client";
/* Tour guiado: destaca partes da interface, uma por vez. Pode pular e rever pelo Perfil. */
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { useApp } from "./app-context";

const STEPS: { sel?: string; title: string; text: string }[] = [
  { title: "Boas-vindas", text: "Um tour rápido, em 8 passos. Você pode pular quando quiser." },
  { sel: "[data-tour=mission]", title: "Meta de hoje", text: "Uma lista curta para hoje, nesta ordem, que se marca sozinha. Cada item feito já conta, e dá para parar quando quiser." },
  { sel: "[data-tour=level]", title: "Personagem e níveis", text: "Cada prática dá XP para o seu nível de base e para o da sua classe. Você ganha XP por participar e refletir, nunca por sentir menos ansiedade. Dias sem prática não tiram nada." },
  { sel: "[data-tour=nav-mapa]", title: "Mapa", text: "Os mentores e as missões deles, cada uma com algumas tarefas curtas. Um ! mostra quem tem algo para você. Os chefes também ficam aqui." },
  { sel: "[data-tour=nav-treinar]", title: "Praticar", text: "Para fazer por conta própria: tarefas, atenção plena, autoestima, o Laboratório e leituras curtas." },
  { sel: "[data-tour=nav-jornada]", title: "Personagem", text: "Sua ficha e três abas: Mochila, Kit de bolso e Bestiário." },
  { sel: "[data-tour=notices]", title: "Notificações", text: "O sino junta numa lista só o que está esperando por você: a meta de hoje, um mentor, um item novo. Ganha um pontinho quando há algo." },
  { sel: "[data-tour=profile]", title: "Perfil", text: "Prioridades, lembretes, seus dados e este tour de novo, se quiser." }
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
