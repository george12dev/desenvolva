/* Voz guiada com a fala do próprio navegador (Web Speech API, pt-BR): grátis, sem arquivos de áudio
   e, na maioria dos aparelhos, funciona sem internet. A escolha liga/desliga fica neste aparelho. */
const KEY = "desenvolva.voz-guiada";

export const voiceSupported = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

export function voiceOn(): boolean {
  if (!voiceSupported()) return false;
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setVoiceOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* sem armazenamento */ }
  if (!on) stopVoice();
}

/* Prefere vozes pt-BR mais naturais quando existem; senão, qualquer pt-BR; senão, qualquer português. */
const PREFERRED = /natural|neural|premium|enhanced|aprimorad|google|luciana|francisca|thalita|felipe/i;
function pickVoice(): SpeechSynthesisVoice | null {
  const all = window.speechSynthesis.getVoices();
  const br = all.filter(v => v.lang.replace("_", "-").toLowerCase() === "pt-br");
  const pt = br.length ? br : all.filter(v => v.lang.toLowerCase().startsWith("pt"));
  return pt.find(v => PREFERRED.test(v.name)) ?? pt.find(v => v.localService) ?? pt[0] ?? null;
}

if (voiceSupported()) {
  // As vozes carregam depois da página em alguns navegadores.
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener?.("voiceschanged", () => window.speechSynthesis.getVoices());
  // iPhone/Safari só libera a fala depois de um toque: uma fala vazia no primeiro toque destrava.
  const unlock = () => {
    try { const u = new SpeechSynthesisUtterance(""); u.volume = 0; window.speechSynthesis.speak(u); } catch { /* ok */ }
    document.removeEventListener("pointerdown", unlock, true);
  };
  document.addEventListener("pointerdown", unlock, true);
}

/** Fala as frases em sequência, devagar, uma depois da outra. Interrompe o que estava sendo dito. */
export function say(...lines: string[]) {
  if (!voiceOn()) return;
  const s = window.speechSynthesis;
  s.cancel();
  const voice = pickVoice();
  for (const line of lines) {
    const u = new SpeechSynthesisUtterance(line);
    u.lang = voice?.lang ?? "pt-BR";
    if (voice) u.voice = voice;
    u.rate = 0.85; u.pitch = 0.95; u.volume = 1;
    s.speak(u);
  }
}

export function stopVoice() {
  if (voiceSupported()) window.speechSynthesis.cancel();
}
