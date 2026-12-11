"use client";
/* Personagem: a ficha (nível, classe, atributos) e quatro abas, uma para cada coisa:
   Mochila (com o equipamento), Kit de bolso, Bestiário (o álbum dos monstros) e Conquistas (regiões, níveis, Evolução).
   Com o RPG discreto, vira "Jornada": regiões, títulos e o Kit de bolso. */
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { PageHead } from "@/components/ui";
import { CharacterPanel } from "@/components/character";
import { JourneyView } from "@/components/journey-view";
import { Attributes } from "@/components/ficha";
import { EquipmentPanel } from "@/components/equipment";
import { BagPanel } from "@/components/bag";
import { PocketKit } from "@/components/kit";
import { Bestiary } from "@/components/bestiary";
import { TabPanel, Tabs } from "@/components/tabs";
import { useTab } from "@/lib/use-tab";
import { useSeeWhile } from "@/components/marks";

const TABS = ["mochila", "kit", "bestiario", "conquistas"] as const;
const ITEMS: [typeof TABS[number], string][] = [["mochila", "Mochila"], ["kit", "Kit"], ["bestiario", "Bestiário"], ["conquistas", "Conquistas"]];

function SeeBag() { useSeeWhile("mochila", true); useSeeWhile("equipamento", true); return null; }

function Journey() {
  const { state } = useApp();
  const router = useRouter();
  const hidden = state.profile.rpgHidden;
  const [tab, setTab] = useTab<typeof TABS[number]>("mochila", TABS);

  // endereços antigos: ?tab=missoes|mapa foram para o Mapa
  useEffect(() => {
    const t = new URLSearchParams(location.search).get("tab");
    if (t === "missoes" || t === "mapa") router.replace(t === "missoes" ? "/mapa/#chefes" : "/mapa/");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const resumo = <p className="sm" style={{ marginTop: 18 }}><Link className="link" href="/evolucao/">Ver o resumo da sua evolução</Link></p>;
  if (hidden) return (
    <>
      <PageHead title="Jornada" sub="Regiões, títulos e o seu Kit de bolso." />
      <JourneyView />
      <h2 className="sec-t">Kit de bolso</h2>
      <PocketKit />
      {resumo}
    </>
  );
  return (
    <>
      <PageHead title="Personagem" sub="Sua ficha e o que você carrega." />
      <CharacterPanel />
      <div style={{ marginTop: 18 }}><Tabs value={tab} onChange={setTab} items={ITEMS} label="Partes do personagem" /></div>
      <TabPanel key={tab} tab={tab} label={ITEMS.find(([k]) => k === tab)![1]}>
        {tab === "mochila" && <><SeeBag /><EquipmentPanel /><div style={{ marginTop: 18 }}><BagPanel /></div></>}
        {tab === "kit" && <PocketKit />}
        {tab === "bestiario" && <Bestiary />}
        {tab === "conquistas" && <><Attributes /><div style={{ marginTop: 18 }}><JourneyView /></div>{resumo}</>}
      </TabPanel>
    </>
  );
}
export default function Page() { return <Shell><Journey /></Shell>; }
