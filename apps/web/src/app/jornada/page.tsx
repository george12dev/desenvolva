"use client";
/* Personagem: a ficha (um boneco só, classe e nível; aparência e atributos abrem numa janela) e três abas:
   Mochila (equipamento, itens e lembranças, sem abas dentro), Kit de bolso e Bestiário (monstros e cartas).
   Regiões, níveis e conquistas ficam no Mapa; a Evolução tem botão na ficha.
   Com o RPG discreto, vira "Jornada": regiões, títulos e o Kit de bolso. */
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { PageHead } from "@/components/ui";
import { CharacterPanel } from "@/components/character";
import { JourneyView } from "@/components/journey-view";
import { EquipmentPanel } from "@/components/equipment";
import { BagPanel } from "@/components/bag";
import { PocketKit } from "@/components/kit";
import { Bestiary } from "@/components/bestiary";
import { TabPanel, Tabs } from "@/components/tabs";
import { useTab } from "@/lib/use-tab";
import { useSeeWhile } from "@/components/marks";

const TABS = ["mochila", "kit", "bestiario"] as const;
const ITEMS: [typeof TABS[number], string][] = [["mochila", "Mochila"], ["kit", "Kit de bolso"], ["bestiario", "Bestiário"]];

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
    if (t === "conquistas") router.replace("/mapa/#regioes"); // a aba Conquistas saiu: regiões, níveis e conquistas estão no Mapa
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
        {tab === "mochila" && <><SeeBag /><EquipmentPanel /><BagPanel /></>}
        {tab === "kit" && <PocketKit />}
        {tab === "bestiario" && <Bestiary />}
      </TabPanel>
    </>
  );
}
export default function Page() { return <Shell><Journey /></Shell>; }
