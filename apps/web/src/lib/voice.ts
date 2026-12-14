/* Voz guiada do mindfulness.

   Principal: áudios gravados com uma voz neural (Aoede, Google Cloud Text-to-Speech), um MP3 curto por frase
   em /voz/aoede/ (gerados por scripts/voice). Soam iguais em qualquer aparelho e, depois da primeira
   prática, ficam guardados pelo service worker para tocar sem internet.

   Reserva: a fala do próprio navegador (Web Speech API, pt-BR), só para frases sem áudio
   (instrução editada no admin depois da geração) ou quando um áudio não carrega.

   As frases são faladas uma de cada vez, com uma pausa de respiração entre elas. */
import { VOICE_CLIPS, clipKey, clipText, pauseAfter, practicePhrases, rankVoices, splitSentences } from "@desenvolva/shared";

const KEY = "desenvolva.voz-guiada";

const CLIPS = new Set(VOICE_CLIPS.keys);
const clipUrl = (sentence: string) => (CLIPS.has(clipKey(sentence)) ? `${VOICE_CLIPS.dir}${clipKey(sentence)}.mp3` : null);

const speechOk = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
const audioOk = () => typeof window !== "undefined" && typeof Audio !== "undefined";

export const voiceSupported = () => audioOk() || speechOk();
/** Nome da voz gravada, para mostrar na tela. */
export const voiceName = () => VOICE_CLIPS.name;

export function voiceOn(): boolean {
  if (!voiceSupported()) return false;
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setVoiceOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* sem armazenamento */ }
  if (!on) stopVoice();
}

/* Um único elemento de áudio para tudo: no iPhone ele precisa ser "destravado" num toque
   e depois pode tocar sozinho (a voz começa 1,5 s depois do toque que abriu a prática). */
let player: HTMLAudioElement | null = null;
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
function getPlayer(): HTMLAudioElement | null {
  if (!audioOk()) return null;
  if (!player) { player = new Audio(); player.preload = "auto"; }
  return player;
}

/** Destrava o áudio. Chame SÓ no toque que começa algo com som (a prática guiada).
   Tocar qualquer áudio, mesmo silêncio, faz o celular pausar a música de outro app;
   por isso nada de áudio ao abrir o app nem no primeiro toque qualquer. */
export function unlockSound() {
  if (!voiceOn()) return;
  const p = getPlayer();
  if (p && !p.src) { p.src = SILENCE; p.play().then(() => p.pause()).catch(() => {}); }
  if (speechOk()) {
    try { const u = new SpeechSynthesisUtterance(""); u.volume = 0; window.speechSynthesis.speak(u); } catch { /* ok */ }
    window.speechSynthesis.getVoices();
  }
}

/** Baixa (e o service worker guarda) os áudios de uma prática, para a próxima vez funcionar sem internet. */
export function prefetchVoice(p: { name: string; cues: string[] }) {
  if (!audioOk() || !voiceOn() || typeof fetch === "undefined") return;
  const urls = practicePhrases(p).map(clipUrl).filter((u): u is string => !!u);
  let i = 0;
  // Poucos por vez, para não disputar a rede com a primeira frase.
  const next = (): Promise<void> => (i < urls.length ? fetch(urls[i++]).then(() => {}, () => {}).then(next) : Promise.resolve());
  void Promise.all([next(), next(), next()]);
}

/* Reserva: melhor voz pt-BR do aparelho. */
function speakFallback(text: string, done: () => void) {
  if (!speechOk()) { done(); return; }
  const voices = rankVoices(window.speechSynthesis.getVoices());
  const voice = voices[0];
  const u = new SpeechSynthesisUtterance(text.replace(/(…|\.\.\.)$/, ""));
  u.lang = voice?.lang ?? "pt-BR";
  if (voice) u.voice = voice;
  u.rate = 0.85;
  u.onend = done; u.onerror = done;
  // Alguns navegadores esquecem de avisar o fim: segue depois do tempo estimado da frase.
  timer = setTimeout(done, 2500 + text.length * 100);
  window.speechSynthesis.speak(u);
}

/* Fila própria: uma frase por vez e uma pausa entre elas. "gen" muda a cada nova fala ou parada,
   e a fila antiga simplesmente para de andar. */
let gen = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

/** Fala as frases em sequência, com pausas entre elas. Interrompe o que estava sendo dito. */
export function say(...lines: string[]) {
  if (!voiceOn()) return;
  stopVoice();
  const my = gen;
  const parts = lines.flatMap(splitSentences).map(clipText);

  const speak = (i: number) => {
    if (my !== gen || i >= parts.length) return;
    let done = false;
    const next = () => {
      if (done || my !== gen) return;
      done = true; clearTimeout(timer);
      timer = setTimeout(() => speak(i + 1), pauseAfter(parts[i]));
    };
    const url = clipUrl(parts[i]);
    const p = url ? getPlayer() : null;
    if (!url || !p) { speakFallback(parts[i], next); return; }
    let fell = false;
    const fallback = () => { if (fell || done || my !== gen) return; fell = true; clearTimeout(timer); speakFallback(parts[i], next); };
    p.onended = next;
    p.onerror = fallback;
    p.src = url;
    p.play().catch(fallback);
    // Rede lenta ou áudio travado: depois de 12 s segue com a voz do aparelho.
    timer = setTimeout(() => { if (p.currentTime === 0) { p.pause(); fallback(); } }, 12000);
  };
  speak(0);
}

export function stopVoice() {
  gen++;
  clearTimeout(timer);
  if (player) { player.onended = null; player.onerror = null; player.pause(); }
  if (speechOk()) window.speechSynthesis.cancel();
}
