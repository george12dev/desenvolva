"use client";
/* "Uma qualidade sua": cartão pequeno no Hoje com a pergunta do dia. A resposta vai para o Inventário de Valor.
   Some no dia em que já tem algo novo no Inventário ou depois de "Hoje não". Spec: docs/specs/qualidade-do-dia.md */
import { useEffect, useState, type FormEvent } from "react";
import { dayKey, QUALITY_WORDS, qualityAnsweredToday, qualityMemory, qualityOfDay } from "@desenvolva/shared";
import { act } from "@/lib/api";
import { track } from "@/lib/usage";
import { useApp } from "@/components/app-context";

const KEY = "desenvolva.qualidadeHojeNao";

/** Dia em que a pessoa tocou "Hoje não" (só neste aparelho). null = ainda lendo. */
function useSkipDay(): [string | null, (day: string) => void] {
  const [day, set] = useState<string | null>(null);
  useEffect(() => { try { set(localStorage.getItem(KEY) || ""); } catch { set(""); } }, []);
  return [day, (d: string) => { try { localStorage.setItem(KEY, d); } catch { /* sem armazenamento: só esconde agora */ } set(d); }];
}

export function QualityCard() {
  const { state, reward } = useApp();
  const [skipDay, setSkipDay] = useSkipDay();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const now = Date.now();
  const today = dayKey(now, state.profile.timezone);
  const p = qualityOfDay(now, state.profile.timezone);

  if (saved !== null) {
    const memory = qualityMemory(state, now);
    return (
      <section className="card flat quality" data-testid="quality" style={{ marginTop: 14 }}>
        <p className="xs mut">Uma qualidade sua</p>
        <p style={{ margin: "4px 0 0" }}>Guardado no seu Inventário de Valor.</p>
        {memory && <p className="sm" style={{ marginTop: 10 }}><span className="mut">Você também já escreveu:</span> <q>{memory}</q></p>}
        <button type="button" className="link sm" style={{ marginTop: 10 }} onClick={() => setSaved(null)}>Fechar</button>
      </section>
    );
  }
  if (skipDay === null || skipDay === today || qualityAnsweredToday(state, now)) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setBusy(true);
    const r = await reward(act("/inventory", { category: p.cat, text: t }), "Guardado.");
    setBusy(false);
    if (r) { track("qualidade:respondida"); setSaved(t); }
  };
  const later = () => { track("qualidade:hoje-nao"); setSkipDay(today); };

  return (
    <section className="card flat quality" data-testid="quality" aria-labelledby="quality-q" style={{ marginTop: 14 }}>
      <p className="xs mut">Uma qualidade sua</p>
      <h3 id="quality-q" style={{ margin: "4px 0 10px", fontSize: 16 }}>{p.q}</h3>
      <form className="stack" onSubmit={submit}>
        <input type="text" value={text} onChange={e => setText(e.target.value)} maxLength={160} placeholder={p.hint} aria-label="Sua resposta, em uma frase" />
        <details className="qwords">
          <summary className="link sm">Não vem nada? Escolha uma</summary>
          <div className="chips" role="group" aria-label="Qualidades prontas" style={{ marginTop: 8 }}>
            {QUALITY_WORDS.map(w => <button key={w} type="button" className={`chip ${text === w ? "sel" : ""}`} aria-pressed={text === w} onClick={() => setText(w)}>{w}</button>)}
          </div>
          <p className="xs dim" style={{ marginTop: 6 }}>Se quiser, conte onde ela apareceu.</p>
        </details>
        <div className="row" style={{ gap: 12, alignItems: "center" }}>
          <button type="submit" className="btn pri sm" disabled={busy || !text.trim()}>Guardar</button>
          <button type="button" className="link sm" onClick={later} disabled={busy}>Hoje não</button>
        </div>
      </form>
    </section>
  );
}
