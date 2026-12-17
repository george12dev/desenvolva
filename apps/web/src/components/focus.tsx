"use client";
/* Meu foco (docs/specs/meu-foco.md, docs/specs/foco-autoestima.md): liga por padrão; desliga no Perfil. Guardado só neste aparelho. */
import { useEffect, useState } from "react";
import { focusContent, pickedToday, type Content } from "@desenvolva/shared";
import { useApp } from "./app-context";

const KEY = "desenvolva:foco";
const EVT = "desenvolva:foco";

export function useFocus(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const read = () => { try { setOn(localStorage.getItem(KEY) !== "0"); } catch { setOn(true); } };
    read();
    window.addEventListener(EVT, read);
    return () => window.removeEventListener(EVT, read);
  }, []);
  const set = (v: boolean) => {
    setOn(v);
    try { localStorage.setItem(KEY, v ? "1" : "0"); } catch { /* vale só nesta visita */ }
    window.dispatchEvent(new Event(EVT));
  };
  return [on, set];
}

/** O conteúdo filtrado pelo foco, quando ligado. O desafio escolhido hoje na escada continua valendo. */
export function useFocusContent(content: Content): Content {
  const [on] = useFocus();
  const { state } = useApp();
  const picked = pickedToday(state);
  return on ? focusContent(content, picked ? [picked] : []) : content;
}
