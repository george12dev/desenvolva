"use client";
import { useEffect, useState } from "react";
/** Nomes antigos de abas que ainda podem chegar por links. */
const ALIAS: Record<string, string> = { desafios: "missoes", jornada: "personagem" };
/** Aba guardada em ?tab= (permite links diretos como /treinar/?tab=mindfulness). */
export function useTab<T extends string>(def: T, allowed: readonly T[]) {
  const [tab, setTab] = useState<T>(def);
  useEffect(() => {
    const raw = new URLSearchParams(location.search).get("tab");
    const t = ((raw && ALIAS[raw]) || raw) as T | null;
    if (t && allowed.includes(t)) setTab(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const change = (t: T) => {
    setTab(t);
    const u = new URL(location.href); u.searchParams.set("tab", t); history.replaceState(null, "", u);
  };
  return [tab, change] as const;
}
