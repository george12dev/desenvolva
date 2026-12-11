"use client";
/* Retorno imediato ao tocar num botão que chama o servidor.
   O botão tocado ganha data-busy (spinner + aria-busy) e ignora toques repetidos até a resposta chegar;
   a barra fina no topo (BusyBar) mostra que há algo em andamento e avisa se estiver demorando. */

const TAP_WINDOW = 1500; // ms entre o toque e o início do pedido para ligar os dois
let last: { el: HTMLElement; t: number } | null = null;
let count = 0;
const subs = new Set<(n: number) => void>();
const emit = () => subs.forEach(s => s(count));

function trigger(e: Event): HTMLElement | null {
  if (e.type === "submit") {
    const form = e.target as HTMLFormElement;
    return ((e as SubmitEvent).submitter as HTMLElement | null) ?? form.querySelector<HTMLElement>("button[type=submit], button:not([type])");
  }
  return (e.target as Element | null)?.closest?.<HTMLElement>("button, [role=button], a.btn") ?? null;
}

/** Liga o rastreio de toques (uma vez por página). */
export function installTapTracking() {
  if (typeof document === "undefined" || (window as { __tapTrack?: boolean }).__tapTrack) return;
  (window as { __tapTrack?: boolean }).__tapTrack = true;
  // toque repetido num botão ocupado não faz nada (evita registrar duas vezes)
  const guard = (e: Event) => {
    if ((e.target as Element | null)?.closest?.("[data-busy]")) { e.preventDefault(); e.stopPropagation(); return; }
    const el = trigger(e);
    if (el) last = { el, t: Date.now() };
  };
  document.addEventListener("click", guard, true);
  document.addEventListener("submit", guard, true);
}

/** Quantos pedidos estão em andamento. */
export function onBusy(cb: (n: number) => void) { subs.add(cb); cb(count); return () => { subs.delete(cb); }; }

/** Marca como ocupado o botão tocado agora há pouco (ou `el`) enquanto `work` não termina. */
export async function busy<T>(work: Promise<T> | (() => Promise<T>), el?: HTMLElement | null): Promise<T> {
  const tap = last && Date.now() - last.t < TAP_WINDOW ? last.el : null;
  last = null;
  const btn = el ?? tap;
  const mark = !!btn && btn.isConnected && !btn.hasAttribute("data-busy");
  if (mark) { btn!.setAttribute("data-busy", ""); btn!.setAttribute("aria-busy", "true"); }
  count++; emit();
  try {
    return await (typeof work === "function" ? work() : work);
  } finally {
    if (mark) { btn!.removeAttribute("data-busy"); btn!.removeAttribute("aria-busy"); }
    count--; emit();
  }
}
