"use client";
/* Laboratório: experimentos comportamentais e registro de pensamentos, com aba própria na navegação. */
import { Shell } from "@/components/shell";
import { LabView } from "@/components/lab-view";
import { PageHead } from "@/components/ui";

export default function Page() {
  return (
    <Shell>
      <PageHead title="Laboratório" sub="Experimentos na vida real e pensamentos que pedem resposta." />
      <h2 className="sr-only">Experimentos e pensamentos</h2>
      <LabView />
    </Shell>
  );
}
