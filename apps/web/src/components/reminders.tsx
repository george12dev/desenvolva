"use client";
/* Lembretes da Meta de hoje (opcionais): até dois por dia, nos horários e dias escolhidos.
   O texto diz o que falta da meta, sem cobrança. Não chegam se a meta já foi feita ou se você
   escolheu "parar por hoje". Usam Web Push, então chegam com o app fechado. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { DEFAULT_REMINDER, type Reminder } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { busy as withBusy } from "@/lib/busy";
import { useApp } from "./app-context";
import { Icon } from "./ui";

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function b64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}
const supported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isIOS = () => typeof navigator !== "undefined" && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
const standalone = () => typeof window !== "undefined" && (matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);

/** Onde estamos: "ok" (dá para ligar), "ios-install" (iPhone fora do app instalado), "no" (navegador sem suporte). */
export type PushSupport = "ok" | "ios-install" | "no" | "?";
export function usePushSupport(): PushSupport {
  const [s, setS] = useState<PushSupport>("?");
  useEffect(() => { setS(supported() ? "ok" : isIOS() && !standalone() ? "ios-install" : "no"); }, []);
  return s;
}

async function subscribe(): Promise<string | null> {
  const { key } = await api<{ key: string | null }>("/push/key");
  if (!key) return "Os lembretes estão desligados no servidor.";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return isIOS()
    ? "As notificações estão bloqueadas. No iPhone: Ajustes → Notificações → DESENVOLVA → Permitir."
    : "As notificações estão bloqueadas. Toque no cadeado ao lado do endereço (ou em Configurações do site) e permita notificações.";
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  // chave do servidor mudou (ex.: novo deploy com outras chaves): refaz a inscrição
  const cur = sub?.options.applicationServerKey;
  if (sub && cur && btoa(String.fromCharCode(...new Uint8Array(cur))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") !== key) { await sub.unsubscribe(); sub = null; }
  try { sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }); }
  catch (e) {
    console.error("inscrição de push falhou", e);
    // ex.: aba anônima, Brave com "serviços do Google para push" desligado, navegador sem serviço de push
    return "Este navegador não conseguiu ativar as notificações. Tente no Chrome (Android) ou no app instalado na Tela de Início (iPhone), fora de aba anônima.";
  }
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  await api("/push", { method: "PUT", body: { endpoint: j.endpoint, keys: j.keys } });
  return null;
}

/** Liga/desliga o lembrete (pede permissão e inscreve este aparelho ao ligar). */
export function useReminder() {
  const { state, savePrefs, toast } = useApp();
  const r: Reminder = { ...DEFAULT_REMINDER, ...state.profile.reminder };
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Reminder>) => savePrefs({ reminder: { ...r, ...patch } });
  const toggle = async (on = !r.enabled) => {
    if (!on) { await set({ enabled: false }); toast("Lembretes desligados. Nada muda no seu progresso."); return; }
    setBusy(true);
    try {
      const err = await withBusy(subscribe());
      if (err) toast(err, "x", 8000);
      else { await set({ enabled: true }); toast(`Lembrete ligado para as ${r.time}${r.time2 ? ` e ${r.time2}` : ""}. Ele só chega se ainda faltar algo da meta.`); }
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível ligar.", "x", 6000); }
    setBusy(false);
  };
  return { r, set, toggle, busy };
}

function InstallSteps() {
  return (
    <div className="card flat stack" style={{ gap: 6 }} data-testid="ios-install">
      <b className="sm">No iPhone, os lembretes só funcionam com o app na Tela de Início</b>
      <ol className="sm mut" style={{ margin: 0, paddingLeft: 18 }}>
        <li>Abra este site no Safari.</li>
        <li>Toque em Compartilhar (o quadrado com a seta para cima).</li>
        <li>Escolha &quot;Adicionar à Tela de Início&quot;.</li>
        <li>Abra o DESENVOLVA pelo ícone novo e volte aqui em Perfil.</li>
      </ol>
      <p className="xs dim">Precisa do iOS 16.4 ou mais novo.</p>
    </div>
  );
}

export function RemindersCard() {
  const { toast } = useApp();
  const { r, set, toggle, busy } = useReminder();
  const sup = usePushSupport();
  const test = async () => {
    try { const err = await withBusy(async () => { const err = await subscribe(); if (!err) await api("/push/test", { method: "POST" }); return err; }); if (err) { toast(err, "x", 8000); return; } toast("Enviado. Deve aparecer em instantes. Se não aparecer, confira se o aparelho não está em modo Não Perturbe."); }
    catch (e) { toast(e instanceof Error ? e.message : "Não foi possível enviar.", "x", 6000); }
  };

  return (
    <div className="card stack" id="lembretes">
      <div className="row between"><h3>Lembrete da meta de hoje</h3>
        <button type="button" role="switch" aria-checked={r.enabled} className={`switch ${r.enabled ? "on" : ""}`} onClick={() => toggle()} disabled={busy || (sup !== "ok" && !r.enabled)} aria-label="Lembrete da meta de hoje"><i /></button></div>
      <p className="sm mut">Chega no celular mesmo com o app fechado e diz o que falta da meta de hoje. No máximo dois por dia. Se a meta já foi feita, ou se você tocou em &quot;Parar por hoje&quot;, ele não aparece.</p>
      {sup === "ios-install" && <InstallSteps />}
      {sup === "no" && <p className="xs dim">Este navegador não aceita notificações. No Android, use o Chrome; no computador, Chrome, Edge ou Firefox.</p>}
      {r.enabled && <>
        <label className="f" style={{ gridTemplateColumns: "minmax(0,1fr) 120px", alignItems: "center" }}>Horário
          <input type="time" value={r.time} onChange={e => e.target.value && set({ time: e.target.value })} /></label>
        {r.time2
          ? <div className="row" style={{ alignItems: "center", gap: 8 }}>
              <label className="f" style={{ flex: 1, gridTemplateColumns: "minmax(0,1fr) 120px", alignItems: "center" }}>Segundo horário
                <input type="time" value={r.time2} onChange={e => e.target.value && set({ time2: e.target.value })} /></label>
              <button type="button" className="btn ghost sm" onClick={() => set({ time2: "" })} aria-label="Tirar o segundo horário"><Icon n="x" /></button>
            </div>
          : <button type="button" className="link sm" style={{ alignSelf: "flex-start" }} onClick={() => set({ time2: r.time < "14:00" ? "19:00" : "09:00" })}><Icon n="plus" /> Adicionar um segundo horário</button>}
        <div><p className="sm mut" style={{ marginBottom: 8 }}>Dias</p>
          <div className="chips" role="group" aria-label="Dias do lembrete">{DAYS.map((d, i) => { const on = r.days.includes(i); return (
            <button key={d} type="button" aria-pressed={on} className={`chip ${on ? "sel" : ""}`} onClick={() => set({ days: on ? r.days.filter(x => x !== i) : [...r.days, i].sort() })}>{d}</button>
          ); })}</div></div>
        <div className="row wrap">
          <button type="button" className="btn ghost sm" onClick={test}><Icon n="spark" />Enviar um teste</button>
          <button type="button" className="btn ghost sm" onClick={() => toggle(false)}>Desligar lembretes</button>
        </div>
        <p className="xs dim">Cada aparelho em que você ligar recebe. Desligar aqui para todos.</p>
      </>}
    </div>
  );
}

const INVITE_KEY = "desenvolva:lembrete-convite";
/** Convite discreto no Início, uma vez: ligar o lembrete com um toque (ou "agora não", que não volta). */
export function ReminderInvite() {
  const { r, toggle, busy } = useReminder();
  const sup = usePushSupport();
  const [hidden, setHidden] = useState(true);
  useEffect(() => { try { setHidden(localStorage.getItem(INVITE_KEY) === "no"); } catch { setHidden(false); } }, []);
  if (hidden || r.enabled || sup === "?" || sup === "no") return null;
  const dismiss = () => { setHidden(true); try { localStorage.setItem(INVITE_KEY, "no"); } catch { /* ok */ } };
  return (
    <div className="card flat stack" data-testid="reminder-invite" style={{ marginTop: 14, gap: 8 }}>
      <div className="row" style={{ alignItems: "center" }}><span className="gold"><Icon n="clock" /></span>
        <p className="sm" style={{ flex: 1 }}>Quer um lembrete da meta de hoje no celular, mesmo com o app fechado? No máximo dois por dia, sem cobrança.</p></div>
      {sup === "ios-install" ? <InstallSteps /> : null}
      <div className="row wrap">
        {sup === "ok" && <button className="btn sm pri" disabled={busy} onClick={() => toggle(true)}>Ligar às {r.time}</button>}
        <Link className="btn sm" href="/perfil/#lembretes">Escolher horário</Link>
        <button className="link sm" onClick={dismiss}>Agora não</button>
      </div>
    </div>
  );
}
