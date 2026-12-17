"use client";
/* Mapa: o centro da jornada. Com quem falar agora (NPC com "!" ou "?"), as missões de cada mentor com as
   tarefas e os chefes (situações reais suas). O modo jogo (mundo aberto) liga só no Perfil; com ele ligado,
   o Mapa mostra o mundo e um link para voltar ao mapa simples. */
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
import { TrailsCard } from "@/components/trails";
import { PracticeNav } from "@/components/practice-nav";

function MapPage() {
  const { state } = useApp();
  const [game, setGame] = useGameMode();
  // /mapa/#regioes (antiga parte "Regiões, níveis e conquistas") agora leva à Evolução, onde ficam as conquistas
  useEffect(() => { if (location.hash === "#regioes" && !state.profile.rpgHidden) location.replace("/evolucao/#conquistas"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (state.profile.rpgHidden) return (
    <>
      <PageHead title="Praticar" sub="Um caminho guiado, um passo de cada vez. Embaixo, o caminho até aqui." />
      <PracticeNav current="trilhas" />
      <TrailsCard />
      <JourneyView />
      <p className="sm" style={{ marginTop: 18 }}><Link className="link" href="/">Voltar para hoje</Link></p>
    </>
  );
  return (
    <>
      <PageHead title="Praticar" sub="Um caminho guiado, um passo de cada vez. Embaixo, o mapa, os mentores e os chefes." />
      <PracticeNav current="trilhas" />
      <TrailsCard />
      <GuideCard />
      {game ? <OpenWorld /> : <GuideScene />}
      {game && <p className="xs" style={{ margin: "8px 0 0", textAlign: "center" }}>
        <button type="button" className="link xs" onClick={() => setGame(false)}>Voltar ao mapa simples</button>
      </p>}
      <WorldPanel scene={false} />
    </>
  );
}
export default function Page() { return <Shell><MapPage /></Shell>; }
