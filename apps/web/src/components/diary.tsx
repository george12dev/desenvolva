"use client";
/* "Baixar meu diário": escolhe o período e gera o PDF no aparelho. */
import { buildDiary, DIARY_PERIODS, type DiaryPeriod } from "@desenvolva/shared";
import { useMemo, useState } from "react";
import { useApp } from "@/components/app-context";
import { busy } from "@/lib/busy";
import { track } from "@/lib/usage";
import { Icon } from "@/components/ui";

export function DiarySheet() {
  const { state, content, toast } = useApp();
  const [period, setPeriod] = useState<DiaryPeriod>("30");
  const diary = useMemo(() => buildDiary(state, content, period), [state, content, period]);
  const total = diary.sections.reduce((n, s) => n + s.entries.length, 0);

  const download = async () => {
    try {
      const { diaryPdf } = await import("@/lib/diary-pdf");
      const blob = await busy(diaryPdf(diary, state.profile.timezone));
      track("diario:pdf");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `meu-diario-${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    } catch { toast("Não foi possível gerar o PDF. Tente de novo.", "x"); }
  };

  return (
    <>
      <h2>Baixar meu diário</h2>
      <p className="mut" style={{ margin: "8px 0 14px" }}>Um PDF com seus pensamentos registrados, experimentos, diário, aprendizados e Inventário de Valor, para ler ou levar a quem acompanha você. Sem XP nem níveis. O arquivo é gerado aqui no aparelho.</p>
      <div className="chips" role="group" aria-label="Período" style={{ marginBottom: 12 }}>
        {DIARY_PERIODS.map(p => <button key={p.id} type="button" aria-pressed={period === p.id} className={`chip ${period === p.id ? "sel" : ""}`} onClick={() => setPeriod(p.id)}>{p.label}</button>)}
      </div>
      <p className="sm mut" style={{ marginBottom: 16 }}>
        {total ? diary.sections.map(s => `${s.title}: ${s.entries.length}`).join(" · ") : "Ainda não há registros neste período. Escolha outro período ou volte depois."}
      </p>
      <button className="btn pri" disabled={!total} onClick={download}><Icon n="down" />Baixar PDF</button>
    </>
  );
}
