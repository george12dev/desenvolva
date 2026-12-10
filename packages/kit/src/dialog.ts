"use client";
/* Foco em diálogos: ao abrir, foca o diálogo e liga o título; Tab fica preso dentro;
   ao fechar, o foco volta para onde estava. */
import { useEffect, type RefObject } from "react";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function useDialogFocus(ref: RefObject<HTMLElement | null>, open: boolean) {
  useEffect(() => {
    if (!open || !ref.current) return;
    const el = ref.current;
    const back = document.activeElement as HTMLElement | null;
    const title = el.querySelector("h2, h1, h3");
    if (title) { title.id ||= "dialog-title"; el.setAttribute("aria-labelledby", title.id); }
    el.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const f = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    el.addEventListener("keydown", trap);
    return () => { el.removeEventListener("keydown", trap); if (back && document.contains(back)) back.focus(); };
  }, [ref, open]);
}
