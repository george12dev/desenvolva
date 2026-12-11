"use client";
/* Laboratório: experimentos comportamentais e registro de pensamentos, com aba própria na navegação. */
import { Shell } from "@/components/shell";
import { LabView } from "@/components/lab-view";
import { PageHead } from "@/components/ui";
import { PracticeNav } from "@/components/practice-nav";

export default function Page() {
  return (
    <Shell>
      <PageHead title="Praticar" sub="Laboratório: experimentos na vida real e pensamentos que pedem resposta." />
      <PracticeNav current="laboratorio" />
      <h2 className="sr-only">Experimentos e pensamentos</h2>
      <LabView />
    </Shell>
  );
}
