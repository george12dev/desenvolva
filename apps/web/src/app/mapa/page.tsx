"use client";
/* Mapa: o centro da jornada. Com quem falar agora (NPC com "!" ou "?"), as missões de cada mentor com as
   tarefas, os chefes (situações reais suas) e, recolhidas embaixo, as regiões e os níveis. */
import Link from "next/link";
import { useEffect } from "react";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { PageHead } from "@/components/ui";
import { GuideCard } from "@/components/guide";
import { GuideScene } from "@/components/scenes";
import { WorldPanel } from "@/components/world";
import { JourneyView } from "@/components/journey-view";
import { OpenWorld } from "@/components/open-world";
import { useGameMode } from "@/lib/game-mode";

function MapPage() {
  const { state } = useApp();
  const [game, setGame] = useGameMode();
  // /mapa/#regioes (antiga aba Conquistas do Personagem) abre a parte recolhida
  useEffect(() => { if (location.hash === "#regioes") { const d = document.getElementById("regioes") as HTMLDetailsElement | null; if (d) { d.open = true; d.scrollIntoView(); } } }, []);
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
      {game ? <OpenWorld /> : <GuideScene />}
      <p className="xs" style={{ margin: "8px 0 0", textAlign: "center" }}>
        <button type="button" className="link xs" onClick={() => setGame(!game)}>{game ? "Voltar ao mapa simples" : "Modo jogo: andar pelo mundo aberto"}</button>
      </p>
      <WorldPanel scene={false} />
      <details className="more" id="regioes" style={{ marginTop: 18 }}>
        <summary>Regiões, níveis e conquistas</summary>
        <JourneyView />
      </details>
    </>
  );
}
export default function Page() { return <Shell><MapPage /></Shell>; }
