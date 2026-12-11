"use client";
/* Lembrete gentil (opcional): um por dia no máximo, no horário e nos dias escolhidos.
   Não chega se você já praticou no dia. Usa Web Push, então funciona com o app fechado. */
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
const isIOS = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
const standalone = () => typeof window !== "undefined" && (matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);

async function subscribe(): Promise<string | null> {
  const { key } = await api<{ key: string | null }>("/push/key");
  if (!key) return "Os lembretes ainda não foram configurados no servidor (faltam as chaves VAPID).";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return "As notificações estão bloqueadas neste navegador. Libere nas configurações do site para receber lembretes.";
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) }));
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  await api("/push", { method: "PUT", body: { endpoint: j.endpoint, keys: j.keys } });
  return null;
}

export function RemindersCard() {
  const { state, savePrefs, toast } = useApp();
  const r: Reminder = { ...DEFAULT_REMINDER, ...state.profile.reminder };
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(true);
  useEffect(() => { setOk(supported()); }, []);

  const set = (patch: Partial<Reminder>) => savePrefs({ reminder: { ...r, ...patch } });
  const toggle = async () => {
    if (r.enabled) { await set({ enabled: false }); toast("Lembrete desligado."); return; }
    setBusy(true);
    try {
      const err = await withBusy(subscribe());
      if (err) toast(err, "x", 6000);
      else { await set({ enabled: true }); toast("Lembrete ligado. Ele só aparece se você ainda não praticou no dia."); }
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível ativar.", "x", 5000); }
    setBusy(false);
  };
  const test = async () => {
    try { const err = await withBusy(async () => { const err = await subscribe(); if (!err) await api("/push/test", { method: "POST" }); return err; }); if (err) { toast(err, "x", 6000); return; } toast("Enviado. Deve aparecer em instantes."); }
    catch (e) { toast(e instanceof Error ? e.message : "Não foi possível enviar.", "x", 5000); }
  };

  return (
    <div className="card stack">
      <div className="row between"><h3>Lembrete gentil</h3>
        <button type="button" role="switch" aria-checked={r.enabled} className={`switch ${r.enabled ? "on" : ""}`} onClick={toggle} disabled={busy || !ok} aria-label="Ligar lembrete"><i /></button></div>
      <p className="sm mut">No máximo um por dia, no horário que você escolher. Se você já praticou no dia, ele não aparece. Desligar não tira nada de você.</p>
      {!ok && <p className="xs dim">Este navegador não aceita notificações.{isIOS() && !standalone() ? " No iPhone, adicione o app à Tela de Início (Compartilhar → Adicionar à Tela de Início) e abra por lá." : ""}</p>}
      {r.enabled && <>
        <label className="f" style={{ gridTemplateColumns: "minmax(0,1fr) 120px", alignItems: "center" }}>Horário
          <input type="time" value={r.time} onChange={e => e.target.value && set({ time: e.target.value })} /></label>
        <div><p className="sm mut" style={{ marginBottom: 8 }}>Dias</p>
          <div className="chips" role="group" aria-label="Dias do lembrete">{DAYS.map((d, i) => { const on = r.days.includes(i); return (
            <button key={d} type="button" aria-pressed={on} className={`chip ${on ? "sel" : ""}`} onClick={() => set({ days: on ? r.days.filter(x => x !== i) : [...r.days, i].sort() })}>{d}</button>
          ); })}</div></div>
        <button type="button" className="btn ghost sm" onClick={test}><Icon n="spark" />Enviar um teste</button>
      </>}
    </div>
  );
}
