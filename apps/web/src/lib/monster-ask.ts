/* Pergunta "algum monstrinho apareceu?" depois de concluir algo (preferência só neste aparelho; começa ligada).
   Missões sociais, experimentos e degraus de chefe perguntam sempre; o resto (pausa, missão em casa)
   no máximo uma vez por dia, para não virar cobrança. */
import type { MonsterAskCtx } from "@desenvolva/shared";

const KEY = "desenvolva.monsterAsk";
const DAY_KEY = "desenvolva.monsterAskDay";
const ALWAYS: MonsterAskCtx[] = ["social", "experimento", "chefe"];

export function monsterAskOn(): boolean {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setMonsterAsk(on: boolean) {
  try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off"); } catch { /* sem armazenamento: segue perguntando */ }
}

/** Decide se pergunta agora e, se sim, marca o dia para os tipos que só perguntam uma vez por dia. */
export function takeMonsterAsk(ctx: MonsterAskCtx, now = new Date()): boolean {
  if (!monsterAskOn()) return false;
  if (ALWAYS.includes(ctx)) return true;
  const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  try {
    const seen = JSON.parse(localStorage.getItem(DAY_KEY) || "{}") as Record<string, string>;
    if (seen[ctx] === today) return false;
    localStorage.setItem(DAY_KEY, JSON.stringify({ ...seen, [ctx]: today }));
  } catch { /* sem armazenamento: pergunta */ }
  return true;
}
