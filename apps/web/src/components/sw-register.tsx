"use client";
import { useEffect } from "react";
import { installErrorReporting } from "@desenvolva/kit";
/* Registra o service worker (PWA) em produção e liga o envio de erros do navegador. */
export function SwRegister() {
  useEffect(() => {
    installErrorReporting(process.env.NEXT_PUBLIC_API_URL, "web");
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
