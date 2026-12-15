/* Seus lugares (docs/specs/meus-lugares.md): opcional, só neste aparelho, como o degrau da escada. */
import { useEffect, useState } from "react";

const KEY = "desenvolva:lugares";

function read(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.filter(x => typeof x === "string") : []; } catch { return []; }
}

export function useMyPlaces(): [string[], (ids: string[]) => void] {
  const [v, setV] = useState<string[]>([]);
  useEffect(() => { setV(read()); }, []);
  return [v, ids => { setV(ids); try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* vale só nesta visita */ } }];
}
