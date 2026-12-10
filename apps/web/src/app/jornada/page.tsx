"use client";
/* Endereço antigo: a tela agora fica em /evolucao/?tab=jornada. */
import { useEffect } from "react";
export default function Page() {
  useEffect(() => { location.replace("/evolucao/?tab=jornada"); }, []);
  return null;
}
