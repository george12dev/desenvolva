"use client";
/* Jornada: a ficha do personagem (nível, atributos, atalhos e runas) e as janelas.
   As janelas (Mochila, Equipar, Habilidades, Bestiário, Missões, Mapa) são as mesmas da barra fixa de baixo
   e abrem por cima da página, uma por vez. Com o RPG discreto, mostra só regiões e títulos. */
import Link from "next/link";
import { useEffect } from "react";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { PageHead } from "@/components/ui";
import { CharacterPanel } from "@/components/character";
import { isWin, useWindows, WindowLauncher } from "@/components/windows";
import { JourneyView } from "@/components/journey-view";
import { Attributes, HardMoment } from "@/components/ficha";

function Journey() {
  const { state } = useApp();
  const { show } = useWindows();
  const hidden = state.profile.rpgHidden;

  // endereços antigos: ?tab=missoes|bestiario|mapa viram a janela correspondente
  useEffect(() => {
    if (hidden) return;
    const q = new URLSearchParams(location.search), t = q.get("tab");
    if (isWin(t) && !q.get("win")) show(t);
  }, [hidden]); // eslint-disable-line react-hooks/exhaustive-deps

  const resumo = <p className="sm" style={{ marginTop: 18 }}><Link className="link" href="/evolucao/">Ver o resumo da sua evolução</Link></p>;
  if (hidden) return (
    <>
      <PageHead title="Jornada" sub="Regiões, títulos e o caminho até aqui." />
      <JourneyView />
      {resumo}
    </>
  );
  return (
    <>
      <PageHead title="Jornada" sub="Seu personagem e as janelas dele." />
      <CharacterPanel />
      <WindowLauncher />
      <Attributes />
      <HardMoment />
      {resumo}
    </>
  );
}
export default function Page() { return <Shell><Journey /></Shell>; }
