"use client";
/* Endereço antigo: a tela agora fica em /evolucao/?tab=personagem. */
import { useEffect } from "react";
export default function Page() {
  useEffect(() => { location.replace("/evolucao/?tab=personagem"); }, []);
  return null;
}
