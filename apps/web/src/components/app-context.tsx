"use client";
/* Estado global do app: sessão, conteúdo, estado do usuário, folhas (modais), toasts e recompensas. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { accountName, byId, ITEM_BY_ID, needsConsent, USAGE_SCREEN, type ActionResult, type Activity, type MonsterAskCtx, type Content, type Lesson, type Practice, type Skill, type Stoic, type UserState } from "@desenvolva/shared";
import { api, apiDirect, ApiError, flushQueue, getContent, getState } from "@/lib/api";
import { isQueued, onPending, setQueueOwner } from "@/lib/offline";
import { clearLocalData, readCache, writeCache } from "@/lib/local-data";
import { busy } from "@/lib/busy";
import { onAuthChange } from "@/lib/auth";
import { useDialogFocus } from "@desenvolva/kit";
import { Icon } from "./ui";
import { ClassChoice } from "./character";
import { MonsterAsk } from "./bestiary";
import { takeMonsterAsk } from "@/lib/monster-ask";
import { track } from "@/lib/usage";
import { ConsentGate } from "./consent";

interface Maps { SK: Record<string, Skill>; ACT: Record<string, Activity>; MP: Record<string, Practice>; LS: Record<string, Lesson>; ST: Record<string, Stoic> }
interface Ctx extends Maps {
  content: Content; state: UserState;
  refresh: () => Promise<void>;
  /** Executa uma ação da API, mostra +XP, conquistas e subida de nível. */
  /** ask: depois de concluir, pergunta (uma vez) se algum monstro apareceu. */
  reward: (p: Promise<ActionResult>, msg: string, opts?: { ask?: MonsterAskCtx }) => Promise<ActionResult | null>;
  /** Executa uma ação simples (sem XP) e recarrega o estado. */
  run: (p: Promise<unknown>, msg?: string) => Promise<boolean>;
  sheet: (node: ReactNode) => void;
  closeSheet: () => void;
  toast: (msg: ReactNode, icon?: string, ms?: number) => void;
  savePrefs: (p: Partial<UserState["profile"]>) => Promise<void>;
  startTour: () => void;
  tourOn: boolean; setTourOn: (v: boolean) => void;
  /** Sem conexão com a API (mostrando a última cópia salva neste aparelho). */
  offline: boolean;
  /** Ações guardadas esperando conexão. */
  pendingCount: number;
  /** Nome vindo da conta de login (Google), para sugerir no campo de nome. "" quando não há. */
  accountName: string;
}
const QUEUED_MSG = "Guardado neste aparelho. Envio quando a internet voltar.";
const C = createContext<Ctx | null>(null);
export const useApp = () => { const c = useContext(C); if (!c) throw new Error("useApp fora do provider"); return c; };

export function AppProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<unknown>(undefined);
  const [content, setContent] = useState<Content | null>(null);
  const [state, setState] = useState<UserState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheetNode, setSheetNode] = useState<ReactNode>(null);
  const [toastNode, setToastNode] = useState<{ id: number; node: ReactNode; icon: string } | null>(null);
  const [burst, setBurst] = useState<{ id: number; xp: number } | null>(null);
  const [tourOn, setTourOn] = useState(false);
  const [offline, setOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  useDialogFocus(sheetRef, !!sheetNode);
  const toastQ = useRef<{ node: ReactNode; icon: string; ms: number }[]>([]);
  const toastBusy = useRef(false);
  const isAuthPage = ["/entrar", "/sobre", "/privacidade", "/termos"].some(p => path?.startsWith(p)); // páginas abertas sem login

  useEffect(() => onAuthChange(s => setSession(s)), []);
  // dados guardados neste aparelho pertencem a uma conta; sem ninguém conectado, são apagados
  const uid = session === "local" ? "local" : (session as { user?: { id?: string } } | null | undefined)?.user?.id ?? null;
  const uidRef = useRef<string | null>(null);
  uidRef.current = uid;
  useEffect(() => {
    if (session === null) clearLocalData();
    else if (uid) setQueueOwner(uid);
  }, [session, uid]);

  const refresh = useCallback(async () => {
    try {
      const s = await getState(); setState(s); setOffline(false);
      if (uidRef.current) writeCache(uidRef.current, { state: s });
    } catch (e) { if (e instanceof ApiError && e.status === 0) setOffline(true); else throw e; }
  }, []);
  /** Depois de uma ação: usa o estado que a API já devolveu; só pede de novo se não veio. */
  const settle = useCallback(async (r: unknown) => {
    if (isQueued(r)) return;
    const s = (r as { state?: UserState } | null)?.state;
    if (!s) return refresh();
    setState(s); setOffline(false);
    if (uidRef.current) writeCache(uidRef.current, { state: s });
  }, [refresh]);

  useEffect(() => {
    if (session === undefined || isAuthPage) return;
    if (!session) { router.replace("/entrar/"); return; }
    let alive = true;
    Promise.all([getContent(), getState()])
      .then(([c, s]) => {
        if (!alive) return; setContent(c); setState(s); setError(null); setOffline(false);
        if (uid) writeCache(uid, { content: c, state: s });
      })
      .catch((e: unknown) => {
        if (!alive) return;
        if (e instanceof ApiError && e.status === 401) { router.replace("/entrar/"); return; }
        if (e instanceof ApiError && e.status === 0) {
          const c = uid ? readCache(uid) : null;
          if (c) { setContent(c.content); setState(c.state); setOffline(true); return; }
        }
        setError(e instanceof Error ? e.message : "Erro ao carregar");
      });
    return () => { alive = false; };
  }, [session, uid, isAuthPage, router]);

  // contagem anônima: uma visita por tela aberta (só o nome da tela)
  const consented = !!state && !needsConsent(state.profile);
  useEffect(() => {
    if (!consented || !path) return;
    const e = USAGE_SCREEN[path.endsWith("/") ? path : path + "/"];
    if (e) track(e);
  }, [path, consented]);

  // fuso do usuário para os limites diários
  useEffect(() => {
    if (!state) return;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== state.profile.timezone && !offline) apiDirect("/me", { method: "PATCH", body: { timezone: tz } }).catch(() => {});
  }, [state?.profile.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // fila offline: envia ao abrir, quando a conexão volta e quando o app volta a ficar visível
  useEffect(() => onPending(setPendingCount), []);
  const loaded = !!state;
  useEffect(() => {
    if (!loaded) return;
    const go = async () => {
      const r = await flushQueue();
      if (r.sent || r.dropped) {
        await refresh().catch(() => {});
        if (r.sent) toast(`${r.sent} ${r.sent === 1 ? "registro enviado" : "registros enviados"}. Obrigado pela paciência.`);
        if (r.dropped) toast(`${r.dropped} ${r.dropped === 1 ? "registro não pôde" : "registros não puderam"} ser enviados (já não eram válidos).`, "x", 5000);
      }
    };
    go();
    const vis = () => { if (document.visibilityState === "visible") go(); };
    window.addEventListener("online", go); document.addEventListener("visibilitychange", vis);
    return () => { window.removeEventListener("online", go); document.removeEventListener("visibilitychange", vis); };
  }, [loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const pump = useCallback(() => {
    if (toastBusy.current) return;
    const next = toastQ.current.shift();
    if (!next) return;
    toastBusy.current = true;
    setToastNode({ id: Date.now(), node: next.node, icon: next.icon });
    toastTimer.current = setTimeout(() => toastDone.current(), next.ms);
  }, []);
  // tocar no aviso fecha na hora: ele nunca fica parado em cima do que a pessoa quer tocar
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toastDone = useRef(() => {});
  toastDone.current = () => { clearTimeout(toastTimer.current); setToastNode(null); toastBusy.current = false; setTimeout(pump, 250); };
  const toast = useCallback((node: ReactNode, icon = "check", ms = 2800) => { toastQ.current.push({ node, icon, ms }); pump(); }, [pump]);
  const closeSheet = useCallback(() => setSheetNode(null), []);
  const sheet = useCallback((node: ReactNode) => setSheetNode(node), []);

  const fail = useCallback((e: unknown) => toast(e instanceof Error ? e.message : "Algo deu errado.", "x", 4000), [toast]);

  const reward = useCallback(async (p: Promise<ActionResult>, msg: string, opts?: { ask?: MonsterAskCtx }) => {
    try {
      // o botão tocado mostra "carregando" até o estado novo chegar
      const r = await busy(async () => { const r = await p; await settle(r); return r; });
      setSheetNode(null);
      if (isQueued(r)) { toast(QUEUED_MSG, "check", 3600); return r; }
      if (r.xp > 0) setBurst({ id: Date.now(), xp: r.xp });
      setTimeout(() => {
        const rpgOn = !state?.profile.rpgHidden;
        // um só nível visível: o de base ("Nível N"), no mesmo aviso do XP (um aviso a menos na fila)
        const lv = rpgOn && r.rpg?.base ? r.rpg.base : null;
        toast(<span>{msg} {r.xp > 0 && <b>+{r.xp} XP</b>}{lv ? <> · Nível <b>{lv}</b></> : null}</span>, lv ? "spark" : "check", lv ? 3400 : 2800);
        for (const a of r.achievements) toast(<span>Conquista: <b>{a.name}</b></span>, "trophy", 3000);
        if (rpgOn) for (const id of r.rpg?.items ?? []) toast(<span>Peça nova no visual: <b>{ITEM_BY_ID[id]?.name ?? id}</b></span>, "star", 3000);
        // uma tela de recompensa por vez. Títulos (níveis com nome) só existem no RPG discreto: com o RPG visível,
        // o único nível é o Nível do personagem, então a tela de título não abre.
        if (!rpgOn && r.levelUp && content) setTimeout(() => setSheetNode(<LevelUp n={r.levelUp!} content={content} number={!rpgOn} close={() => setSheetNode(null)} />), 1200);
        else if (rpgOn && r.rpg?.advance) setTimeout(() => setSheetNode(<ClassChoice />), 1200);
        // concluiu algo: pergunta uma vez se algum monstro apareceu (só se nenhuma outra janela abriu)
        else if (rpgOn && opts?.ask && takeMonsterAsk(opts.ask)) { const ctx = opts.ask; track("monstro:pergunta-vista"); setTimeout(() => setSheetNode(cur => cur ?? <MonsterAsk ctx={ctx} />), 1200); }
      }, r.xp > 0 ? 500 : 0);
      return r;
    } catch (e) { fail(e); return null; }
  }, [settle, toast, content, fail, state?.profile.rpgHidden]);

  const run = useCallback(async (p: Promise<unknown>, msg?: string) => {
    try {
      const r = await busy(async () => { const r = await p; await settle(r); return r; });
      if (isQueued(r)) { toast(QUEUED_MSG, "check", 3600); return true; }
      if (msg) toast(msg); return true;
    } catch (e) { fail(e); return false; }
  }, [settle, toast, fail]);

  const savePrefs = useCallback(async (prefs: Partial<UserState["profile"]>) => {
    setState(s => (s ? { ...s, profile: { ...s.profile, ...prefs } } : s));
    try { await busy(api("/me", { method: "PATCH", body: prefs })); } catch (e) { fail(e); await refresh(); }
  }, [fail, refresh]);

  const startTour = useCallback(() => { setSheetNode(null); router.push("/"); setTimeout(() => setTourOn(true), 350); }, [router]);

  const maps = useMemo<Maps | null>(() => content && ({ SK: byId(content.skills), ACT: byId(content.activities), MP: byId(content.practices), LS: byId(content.lessons), ST: byId(content.stoic) }), [content]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[data-timer-running]")) setSheetNode(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { document.body.style.overflow = sheetNode ? "hidden" : ""; }, [sheetNode]);

  if (isAuthPage) return <>{children}</>;
  if (error) return <div className="loading"><div style={{ textAlign: "center", maxWidth: 360 }}><p style={{ marginBottom: 14 }}>{error}</p><button className="btn pri" onClick={() => location.reload()}>Tentar de novo</button></div></div>;
  if (!content || !state || !maps) return <div className="loading"><div className="spinner" aria-label="Carregando" /></div>;

  // aceite de dados sensíveis (LGPD) antes de qualquer outra tela
  if (needsConsent(state.profile)) return <ConsentGate onDone={refresh} />;

  const meta = session && typeof session === "object" ? (session as { user?: { user_metadata?: Record<string, unknown> } }).user?.user_metadata : null;
  const value: Ctx = { ...maps, content, state, refresh, reward, run, sheet, closeSheet, toast, savePrefs, startTour, tourOn, setTourOn, offline, pendingCount, accountName: accountName(meta) };
  return (
    <C.Provider value={value}>
      {children}
      {sheetNode && (
        <div className="scrim" onClick={e => { if (e.target === e.currentTarget && !document.querySelector("[data-timer-running]")) setSheetNode(null); }}>
          <div className="sheet" ref={sheetRef} tabIndex={-1} role="dialog" aria-modal="true">
            <button className="iconbtn x" onClick={() => setSheetNode(null)} aria-label="Fechar"><Icon n="x" /></button>
            {sheetNode}
          </div>
        </div>
      )}
      {toastNode && <div className={`toast ${sheetNode ? "top" : ""}`} role="status" key={toastNode.id} onClick={() => toastDone.current()}><Icon n={toastNode.icon} /><span>{toastNode.node}</span></div>}
      {burst && <Burst key={burst.id} xp={burst.xp} done={() => setBurst(null)} />}
    </C.Provider>
  );
}

function Burst({ xp, done }: { xp: number; done: () => void }) {
  useEffect(() => { const t = setTimeout(done, 1500); return () => clearTimeout(t); }, [done]);
  return (
    <div className="burst" aria-hidden="true">
      <span>+{xp} XP</span>
      {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, d = 70 + (i % 3) * 26; return <i key={i} style={{ ["--dx" as string]: `${Math.cos(a) * d}px`, ["--dy" as string]: `${Math.sin(a) * d}px` }} />; })}
    </div>
  );
}

/** Título novo. Com o RPG visível, o número do título não aparece: o único número visível é o Nível do personagem. */
function LevelUp({ n, content, number, close }: { n: number; content: Content; number: boolean; close: () => void }) {
  const L = content.levels[n - 1];
  return (
    <div style={{ textAlign: "center", padding: "10px 0 4px" }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}><span className="lvl" style={{ border: 0, display: "block", padding: 0 }}><span className="n" style={{ width: 72, height: 72, fontSize: 30, borderColor: L.color, color: L.color, margin: "0 auto" }}>{number ? n : <Icon n="star" />}</span></span></div>
      <p className="mut sm">Novo título na jornada</p>
      <h2 style={{ fontSize: 28, margin: "6px 0 10px" }}>{L.name}</h2>
      <p className="mut">{L.desc}</p>
      <button className="btn pri full" style={{ marginTop: 20 }} onClick={close}>Seguir</button>
    </div>
  );
}
