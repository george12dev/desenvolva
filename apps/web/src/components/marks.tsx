"use client";
/* Sinalizadores "!" nas abas e janelas onde há algo para você fazer. As regras estão em
   packages/shared/src/marks.ts; aqui ficam o que você já viu (neste aparelho) e o desenho do sinal. */
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { dayKey, markSeen, MARK_LABEL, MARK_SEEN_CLEARS, placeMarks, visibleMarks, type MarkPlace } from "@desenvolva/shared";
import { useApp } from "./app-context";

const subs = new Set<() => void>();
const seenKey = (uid: string) => `desenvolva:visto:${uid}`;
const restKey = (day: string) => `desenvolva:dia:${day}`;
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const subscribe = (fn: () => void) => {
  subs.add(fn);
  const on = (e: StorageEvent) => { if (e.key?.startsWith("desenvolva:")) fn(); };
  window.addEventListener("storage", on);
  // "parar por hoje" é gravado pelo Início sem avisar; olhar de novo ao voltar para a aba basta
  window.addEventListener("focus", fn);
  return () => { subs.delete(fn); window.removeEventListener("storage", on); window.removeEventListener("focus", fn); };
};
const parse = (raw: string | null): Partial<Record<MarkPlace, string>> => { try { return raw ? JSON.parse(raw) : {}; } catch { return {}; } };

/** Os lugares com sinal agora e a função que marca um lugar como visto. */
export function useMarks() {
  const { state, content } = useApp();
  const uid = state.profile.id || "local";
  const day = dayKey(Date.now(), state.profile.timezone);
  const raw = useSyncExternalStore(subscribe, () => `${get(restKey(day)) ?? ""}|${get(seenKey(uid)) ?? ""}`, () => null);
  return useMemo(() => {
    const ready = raw !== null; // no servidor (e no primeiro desenho) nada aparece
    const [rest, ...json] = (raw ?? "").split("|");
    const seen = parse(json.join("|"));
    const sigs = placeMarks(state, content, { rested: rest === "rest" });
    const on = new Set(ready ? visibleMarks(sigs, seen) : []);
    const see = (p: MarkPlace) => {
      if (!MARK_SEEN_CLEARS.includes(p) || !sigs[p]) return;
      const cur = parse(get(seenKey(uid)));
      const next = markSeen(cur[p], sigs[p]);
      if (cur[p] === next) return;
      try { localStorage.setItem(seenKey(uid), JSON.stringify({ ...cur, [p]: next })); } catch { /* sem armazenamento */ }
      subs.forEach(fn => fn());
    };
    return { on, see, sigs };
  }, [raw, state, content, uid]);
}

/** Marca o lugar como visto enquanto ele está aberto (e de novo se chegar algo enquanto você olha). */
export function useSeeWhile(place: MarkPlace | null, active: boolean) {
  const { see, sigs } = useMarks();
  const sig = place ? sigs[place] : "";
  useEffect(() => { if (place && active) see(place); }, [place, active, sig]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** O sinal: o mesmo "!" do Mapa, parado (só o dos mentores balança). */
export function Mark({ place, className = "" }: { place: MarkPlace; className?: string }) {
  return <span className={`hot-mark calm ${className}`} role="img" aria-label={MARK_LABEL[place]} title={MARK_LABEL[place]}>!</span>;
}
