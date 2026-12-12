/* Modo jogo (Perfil ou Mapa): o Mapa vira um mundo aberto para andar com o seu personagem.
   Começa desligado e fica só neste aparelho. Não muda XP nem o que conta. */
import { useEffect, useState } from "react";
import { track } from "./usage";

const KEY = "desenvolva.gameMode";
const EVT = "desenvolva:gamemode";

export function gameModeOn(): boolean {
  try { return localStorage.getItem(KEY) === "on"; } catch { return false; }
}
export function setGameMode(on: boolean) {
  try { if (on) localStorage.setItem(KEY, "on"); else localStorage.removeItem(KEY); } catch { /* sem armazenamento: fica desligado */ }
  window.dispatchEvent(new Event(EVT));
  if (on) track("modo-jogo:ligado"); // contagem anônima: ajuda a decidir se o mundo aberto fica
}
/** Estado do modo jogo, atualizado quando muda em outra parte do app ou em outra aba. */
export function useGameMode(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = () => setOn(gameModeOn());
    read();
    window.addEventListener(EVT, read); window.addEventListener("storage", read);
    return () => { window.removeEventListener(EVT, read); window.removeEventListener("storage", read); };
  }, []);
  return [on, setGameMode];
}
