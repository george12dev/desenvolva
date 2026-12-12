/* Gera o PDF do diário no próprio aparelho (nada sai para outro serviço).
   jsPDF é carregado só quando a pessoa pede o arquivo. */
import { diaryDate, type Diary } from "@desenvolva/shared";

/** As fontes padrão do PDF só têm o alfabeto latino (acentos do português incluídos):
    emojis e outros símbolos saem do texto para não virarem lixo. */
const EXTRA = "“”‘’–—…•€";
export function pdfSafe(t: string): string {
  return t.normalize("NFC").replace(/\r\n?/g, "\n").replace(/\t/g, "  ")
    .replace(/[^\n\x20-\x7E -ÿ]/gu, ch => (EXTRA.includes(ch) ? ch : ""))
    .replace(/[  ]{2,}/g, " ");
}

export async function diaryPdf(d: Diary, timezone?: string): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const M = 18, maxW = W - 2 * M, bottom = H - 16;
  let y = M;
  const ink = () => doc.setTextColor(30, 34, 48), mut = () => doc.setTextColor(105, 112, 135);
  const room = (h: number) => { if (y + h > bottom) { doc.addPage(); y = M; } };
  const para = (text: string, size: number, style: "normal" | "bold" = "normal", gap = 1.5, indent = 0) => {
    doc.setFont("helvetica", style); doc.setFontSize(size);
    const lh = size * 0.42;
    for (const line of doc.splitTextToSize(pdfSafe(text), maxW - indent) as string[]) { room(lh); doc.text(line, M + indent, y + lh * 0.8); y += lh; }
    y += gap;
  };

  ink(); para(d.title, 22, "bold", 1);
  mut(); para([d.who, d.period].filter(Boolean).join(" · "), 11, "normal", 1);
  para(`Gerado em ${d.generated}`, 9, "normal", 3);
  ink(); para(d.note, 10, "normal", 6);
  if (!d.sections.length) { mut(); para("Ainda não há registros neste período.", 11); }

  for (const sec of d.sections) {
    room(24);
    doc.setDrawColor(200, 180, 120); doc.setLineWidth(0.4); doc.line(M, y, W - M, y); y += 4;
    ink(); para(sec.title, 15, "bold", 0.5);
    mut(); para(sec.intro, 9.5, "normal", 4);
    for (const e of sec.entries) {
      room(14);
      mut(); para(diaryDate(e.ts, timezone), 9, "normal", 0.3);
      ink(); para(e.title, 11.5, "bold", 1);
      for (const [label, text] of e.lines) {
        if (label) { mut(); para(label, 8.5, "bold", 0.2, 3); }
        ink(); para(text, 10.5, "normal", 1.6, 3);
      }
      y += 2.5;
    }
    y += 3;
  }

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFont("helvetica", "normal"); doc.setFontSize(8); mut();
    doc.text(pdfSafe(`DESENVOLVA · Meu diário · ${i}/${n}`), W / 2, H - 8, { align: "center" });
  }
  return doc.output("blob");
}
