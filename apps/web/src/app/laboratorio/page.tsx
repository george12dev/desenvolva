"use client";
/* Endereço antigo: a tela agora fica em /treinar/?tab=laboratorio. */
import { useEffect } from "react";
export default function Page() {
  useEffect(() => { location.replace("/treinar/?tab=laboratorio"); }, []);
  return null;
}
