"use client";
/* Mapa: o centro da jornada. Com quem falar agora (NPC com "!" ou "?"), as missões de cada mentor com as
   tarefas, os chefes (situações reais suas) e, recolhidas embaixo, as regiões e os níveis. */
import Link from "next/link";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { PageHead } from "@/components/ui";
import { GuideCard } from "@/components/guide";
import { GuideScene } from "@/components/scenes";
import { WorldPanel } from "@/components/world";
import { JourneyView } from "@/components/journey-view";

function MapPage() {
  const { state } = useApp();
  if (state.profile.rpgHidden) return (
    <>
      <PageHead title="Mapa" sub="Regiões e o caminho até aqui." />
      <JourneyView />
      <p className="sm" style={{ marginTop: 18 }}><Link className="link" href="/">Voltar para hoje</Link></p>
    </>
  );
  return (
    <>
      <PageHead title="Mapa" sub="Com quem falar, suas missões e seus chefes." />
      <GuideCard />
      <GuideScene />
      <WorldPanel scene={false} />
      <details className="more" style={{ marginTop: 18 }}>
        <summary>Regiões e níveis</summary>
        <JourneyView />
      </details>
    </>
  );
}
export default function Page() { return <Shell><MapPage /></Shell>; }
