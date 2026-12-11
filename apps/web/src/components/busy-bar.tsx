"use client";
/* Barra fina no topo enquanto o app espera o servidor; depois de alguns segundos, avisa que está demorando. */
import { useEffect, useState } from "react";
import { installTapTracking, onBusy } from "@/lib/busy";

const SLOW_MS = 6000;

export function BusyBar() {
  const [n, setN] = useState(0);
  const [slow, setSlow] = useState(false);
  useEffect(() => { installTapTracking(); return onBusy(setN); }, []);
  useEffect(() => {
    if (!n) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [n > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {n > 0 && <div className="busybar" aria-hidden="true"><i /></div>}
      <div role="status" aria-live="polite" className={slow ? "busyslow" : "sr-only"}>
        {slow ? "Ainda carregando… a conexão parece lenta. Pode esperar, não precisa tocar de novo." : n > 0 ? "Carregando…" : ""}
      </div>
    </>
  );
}
