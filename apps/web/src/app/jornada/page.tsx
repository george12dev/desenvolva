"use client";
/* Jornada: o lado RPG em um lugar só, em quatro partes (Ficha, Missões, Bestiário, Mapa).
   A Ficha junta personagem, atributos, atalhos e runas, e as janelas Mochila, Equipar e Habilidades. Com o RPG discreto, mostra só regiões e títulos.
   Atalhos: Alt + B, U, M trocam de parte; Alt + E, Q, S abrem uma janela da Ficha. */
import Link from "next/link";
import { useEffect } from "react";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { TabPanel, Tabs } from "@/components/tabs";
import { PageHead } from "@/components/ui";
import { useTab } from "@/lib/use-tab";
import { CharacterPanel } from "@/components/character";
import { CharacterWindows, WINDOWS, type WinId } from "@/components/windows";
import { WorldPanel } from "@/components/world";
import { Bestiary } from "@/components/bestiary";
import { JourneyView } from "@/components/journey-view";
import { Attributes, HardMoment } from "@/components/ficha";

const PARTS = ["ficha", "missoes", "bestiario", "mapa"] as const;
type Part = (typeof PARTS)[number];
const ITEMS: [Part, string][] = [["ficha", "Ficha"], ["missoes", "Missões"], ["bestiario", "Bestiário"], ["mapa", "Mapa"]];
const FICHA: readonly WinId[] = ["mochila", "equipamento", "habilidades"];

function Journey() {
  const { state } = useApp();
  const [tab, setTab] = useTab<Part>("ficha", PARTS);
  const hidden = state.profile.rpgHidden;

  useEffect(() => {
    if (hidden) return;
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const w = WINDOWS.find(x => e.code === `Key${x.key}`);
      if (!w) return;
      if (FICHA.includes(w.id)) {
        if (tab === "ficha") return; // a barra de janelas da Ficha cuida
        const u = new URL(location.href); u.searchParams.set("win", w.id); history.replaceState(null, "", u);
        e.preventDefault(); setTab("ficha");
      } else { e.preventDefault(); setTab(w.id as Part); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, hidden]); // eslint-disable-line react-hooks/exhaustive-deps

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
      <PageHead title="Jornada" sub="Seu personagem, as missões dos mentores e o que você já venceu." />
      <Tabs value={tab} onChange={setTab} items={ITEMS} label="Partes da jornada" />
      <TabPanel key={tab} tab={tab} label={ITEMS.find(([k]) => k === tab)![1]}>
        {tab === "ficha" ? <><CharacterPanel /><Attributes /><HardMoment /><CharacterWindows ids={FICHA} /></>
          : tab === "missoes" ? <WorldPanel />
          : tab === "bestiario" ? <Bestiary />
          : <><h2 className="sec-t" style={{ marginTop: 0 }}>Mapa e regiões</h2><JourneyView /></>}
      </TabPanel>
      {resumo}
    </>
  );
}
export default function Page() { return <Shell><Journey /></Shell>; }
