"use client";
/* Sessão, conteúdo base (atributos, contextos, tipos de XP), checagem de administrador, folhas e avisos. */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Content } from "@desenvolva/shared";
import { Icon, installErrorReporting, useDialogFocus } from "@desenvolva/kit";
import { api, ApiError } from "@/lib/api";
import { onAuthChange, signOut } from "@/lib/auth";

interface Ctx {
  content: Content;
  sheet: (n: ReactNode) => void;
  closeSheet: () => void;
  toast: (m: ReactNode, icon?: string, ms?: number) => void;
  logout: () => void;
}
const C = createContext<Ctx | null>(null);
export const useAdmin = () => { const c = useContext(C); if (!c) throw new Error("useAdmin fora do provider"); return c; };

type Gate = "loading" | "ok" | "forbidden" | { error: string };

export function AdminProvider({ children }: { children: ReactNode }) {
  const path = usePathname(), router = useRouter();
  const isAuthPage = path?.startsWith("/entrar");
  const [session, setSession] = useState<unknown>(undefined);
  const [gate, setGate] = useState<Gate>("loading");
  const [content, setContent] = useState<Content | null>(null);
  const [sheetNode, setSheetNode] = useState<ReactNode>(null);
  const [toastNode, setToastNode] = useState<{ id: number; node: ReactNode; icon: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialogFocus(sheetRef, !!sheetNode);

  useEffect(() => { installErrorReporting(process.env.NEXT_PUBLIC_API_URL, "admin"); return onAuthChange(s => setSession(s)); }, []);
  useEffect(() => {
    if (session === undefined || isAuthPage) return;
    if (!session) { router.replace("/entrar/"); return; }
    Promise.all([api<Content>("/content"), api("/admin/content")])
      .then(([c]) => { setContent(c); setGate("ok"); })
      .catch(e => {
        if (e instanceof ApiError && e.status === 401) router.replace("/entrar/");
        else if (e instanceof ApiError && e.status === 403) setGate("forbidden");
        else setGate({ error: e instanceof Error ? e.message : "Erro ao carregar" });
      });
  }, [session, isAuthPage, router]);

  const toast = useCallback((node: ReactNode, icon = "check", ms = 2800) => {
    if (timer.current) clearTimeout(timer.current);
    setToastNode({ id: Date.now(), node, icon });
    timer.current = setTimeout(() => setToastNode(null), ms);
  }, []);
  const closeSheet = useCallback(() => setSheetNode(null), []);
  const logout = useCallback(async () => { await signOut(); location.href = "/entrar/"; }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setSheetNode(null); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  useEffect(() => { document.body.style.overflow = sheetNode ? "hidden" : ""; }, [sheetNode]);

  if (isAuthPage) return <>{children}</>;
  if (gate === "forbidden") return (
    <main className="auth"><div className="card stack">
      <h1 style={{ fontSize: 24 }}>Acesso restrito</h1>
      <p className="mut">Esta conta não é administradora. Para liberar, adicione o e-mail em <code>ADMIN_EMAILS</code> na API e entre de novo.</p>
      <button className="btn" onClick={logout}>Sair</button>
    </div></main>
  );
  if (typeof gate === "object") return <div className="loading"><div style={{ textAlign: "center", maxWidth: 360 }}><p style={{ marginBottom: 14 }}>{gate.error}</p><button className="btn pri" onClick={() => location.reload()}>Tentar de novo</button></div></div>;
  if (!content) return <div className="loading"><div className="spinner" aria-label="Carregando" /></div>;

  return (
    <C.Provider value={{ content, sheet: setSheetNode, closeSheet, toast, logout }}>
      {children}
      {sheetNode && (
        <div className="scrim" onClick={e => { if (e.target === e.currentTarget) setSheetNode(null); }}>
          <div className="sheet" ref={sheetRef} tabIndex={-1} role="dialog" aria-modal="true">
            <button className="iconbtn x" onClick={closeSheet} aria-label="Fechar"><Icon n="x" /></button>
            {sheetNode}
          </div>
        </div>
      )}
      {toastNode && <div className="toast" role="status" key={toastNode.id}><Icon n={toastNode.icon} /><span>{toastNode.node}</span></div>}
    </C.Provider>
  );
}
