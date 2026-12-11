/* Voz guiada com a fala do próprio navegador (Web Speech API, pt-BR): grátis, sem arquivos de áudio
   e, com as vozes do aparelho, funciona sem internet. Liga/desliga e a voz escolhida ficam neste aparelho.

   Para soar mais humana:
   - escolhe sozinha a voz mais natural disponível (ranking em packages/shared/src/voice-guide.ts);
   - fala frase por frase, devagar, com uma pausa de respiração entre elas (o navegador não aceita SSML);
   - as instruções têm uma versão escrita para ouvir, em tom de convite. */
import { VOICE_LINES, isNaturalVoice, pauseAfter, rankVoices, splitSentences } from "@desenvolva/shared";

const KEY = "desenvolva.voz-guiada";
const VOICE_KEY = "desenvolva.voz-guiada.voz";

export const voiceSupported = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

export function voiceOn(): boolean {
  if (!voiceSupported()) return false;
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setVoiceOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* sem armazenamento */ }
  if (!on) stopVoice();
}

/* Vozes online (as "Natural" do Edge) não funcionam sem internet: sem rede, ficam de fora. */
function candidates(): SpeechSynthesisVoice[] {
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const all = rankVoices(window.speechSynthesis.getVoices());
  const usable = offline ? all.filter(v => v.localService !== false) : all;
  return usable.length ? usable : all;
}

function pickVoice(): SpeechSynthesisVoice | null {
  const list = candidates();
  let saved: string | null = null;
  try { saved = localStorage.getItem(VOICE_KEY); } catch { /* ok */ }
  return (saved && list.find(v => v.name === saved)) || list[0] || null;
}

/** Nome curto da voz em uso, para mostrar na tela. */
export function voiceName(): string | null {
  if (!voiceSupported()) return null;
  const v = pickVoice();
  return v ? v.name.replace(/^Microsoft\s+/i, "").replace(/\s*-\s*Portuguese.*$/i, "").replace(/\s*\(Natural\)/i, "").trim() : null;
}
/** A voz em uso é das naturais (neural/premium)? Se não for, a tela dá uma dica de como melhorar. */
export function voiceIsNatural(): boolean {
  const v = voiceSupported() ? pickVoice() : null;
  return !!v && isNaturalVoice(v);
}
/** Quantas vozes em português o aparelho oferece (o botão de trocar só aparece com mais de uma). */
export const voiceCount = () => (voiceSupported() ? candidates().length : 0);

/** Passa para a próxima voz da lista (da mais natural para a menos), salva e toca uma amostra. */
export function nextVoice(): string | null {
  const list = candidates();
  if (!list.length) return null;
  const cur = pickVoice();
  const next = list[(Math.max(0, list.findIndex(v => v.name === cur?.name)) + 1) % list.length];
  try { localStorage.setItem(VOICE_KEY, next.name); } catch { /* ok */ }
  say(...VOICE_LINES.sample);
  return voiceName();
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

/* Fila própria: uma frase por vez e uma pausa entre elas. "gen" muda a cada nova fala ou parada,
   e a fila antiga simplesmente para de andar. */
let gen = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Fala as frases em sequência, devagar, com pausas entre elas. Interrompe o que estava sendo dito. */
export function say(...lines: string[]) {
  if (!voiceOn()) return;
  const s = window.speechSynthesis;
  stopVoice();
  const my = gen;
  const parts = lines.flatMap(splitSentences);
  const voice = pickVoice();
  // Vozes neurais já soam calmas perto do ritmo normal; as do aparelho ficam melhores mais lentas.
  const rate = voice && isNaturalVoice(voice) ? 0.88 : 0.8;

  const speak = (i: number) => {
    if (my !== gen || i >= parts.length) return;
    const text = parts[i].replace(/(…|\.\.\.)$/, ",").replace(/,$/, ""); // reticências viram pausa, não som
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voice?.lang ?? "pt-BR";
    if (voice) u.voice = voice;
    u.rate = rate; u.pitch = 1; u.volume = 1;
    let done = false;
    const next = () => {
      if (done || my !== gen) return;
      done = true; clearTimeout(timer);
      timer = setTimeout(() => speak(i + 1), pauseAfter(parts[i]));
    };
    u.onend = next;
    u.onerror = next;
    // Alguns navegadores esquecem de avisar o fim: segue depois do tempo estimado da frase.
    timer = setTimeout(next, 2500 + (text.length * 85) / rate);
    s.speak(u);
  };
  speak(0);
}

export function stopVoice() {
  gen++;
  clearTimeout(timer);
  if (voiceSupported()) window.speechSynthesis.cancel();
}
