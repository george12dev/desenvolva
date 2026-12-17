"use client";
/* Experimentos (docs/specs/abas-novas.md): o motor dos três pilares tem aba própria. Endereço continua /laboratorio/. */
import { Shell } from "@/components/shell";
import { LabView } from "@/components/lab-view";
import { PageHead } from "@/components/ui";

export default function Page() {
  return (
    <Shell>
      <PageHead title="Experimentos" sub="Testar na vida real o que você acha que vai acontecer, e registrar pensamentos que pedem resposta." />
      <h2 className="sr-only">Experimentos e pensamentos</h2>
      <LabView />
    </Shell>
  );
}
