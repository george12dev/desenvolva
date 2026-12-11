"use client";
/* As antigas "janelas" do personagem viraram lugares fixos: o Mapa (NPCs, missões e chefes) e as abas do
   Personagem (Equipamento e Mochila, Kit de bolso, Bestiário, Conquistas). Não há mais barra de janelas por cima
   das páginas: um caminho para cada coisa. `useWindows().show(id)` e links antigos com `?win=` levam ao lugar novo. */
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

export const WINDOWS = [
  { id: "mochila", label: "Mochila", href: "/jornada/?tab=mochila" },
  { id: "equipamento", label: "Equipamento", href: "/jornada/?tab=mochila" },
  { id: "habilidades", label: "Kit de bolso", href: "/jornada/?tab=kit" },
  { id: "bestiario", label: "Bestiário", href: "/jornada/?tab=bestiario" },
  { id: "missoes", label: "Missões", href: "/mapa/#chefes" },
  { id: "mapa", label: "Mapa", href: "/mapa/" }
] as const;
export type WinId = (typeof WINDOWS)[number]["id"];
export const WIN_BY_ID = Object.fromEntries(WINDOWS.map(w => [w.id, w])) as Record<WinId, (typeof WINDOWS)[number]>;
export const isWin = (s: string | null | undefined): s is WinId => !!s && s in WIN_BY_ID;
export const winHref = (id: WinId) => WIN_BY_ID[id].href;

interface WinCtx { show: (id: WinId) => void }
const C = createContext<WinCtx>({ show: () => {} });
export const useWindows = () => useContext(C);

/** Leva cada "janela" ao seu lugar e redireciona endereços antigos (?win=). Fica no Shell. */
export function WindowsProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    const w = new URLSearchParams(location.search).get("win");
    // recarrega de verdade: a página nova lê a aba (?tab=) ao abrir
    if (isWin(w)) location.replace(winHref(w));
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = useCallback((id: WinId) => router.push(winHref(id)), [router]);
  const value = useMemo(() => ({ show }), [show]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
