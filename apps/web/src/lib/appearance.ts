/* Aparência do personagem (Personagem › Aparência): tipo de corpo e tom de pele.
   Só muda o desenho; classe, XP e regras continuam iguais. Fica neste aparelho, como o modo jogo. */
import { useEffect, useState } from "react";
import { BODIES, SKINS, type Body } from "./sprite/rig";

export interface Appearance { body: Body; skin: number }
export const DEFAULT_APPEARANCE: Appearance = { body: "neutro", skin: 0 };
const KEY = "desenvolva.aparencia";
const EVT = "desenvolva:aparencia";

/** Lê e valida o que está salvo; qualquer coisa estranha volta para o padrão. */
export function parseAppearance(raw: string | null): Appearance {
  try {
    const v = JSON.parse(raw ?? "null") as Partial<Appearance> | null;
    return {
      body: v && BODIES.includes(v.body as Body) ? (v.body as Body) : DEFAULT_APPEARANCE.body,
      skin: v && Number.isInteger(v.skin) && v.skin! >= 0 && v.skin! < SKINS.length ? v.skin! : DEFAULT_APPEARANCE.skin
    };
  } catch { return DEFAULT_APPEARANCE; }
}

export function getAppearance(): Appearance {
  try { return parseAppearance(localStorage.getItem(KEY)); } catch { return DEFAULT_APPEARANCE; }
}
export function setAppearance(a: Appearance) {
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* sem armazenamento: vale só agora */ }
  window.dispatchEvent(new Event(EVT));
}
/** Aparência atual, atualizada quando muda em outra parte do app ou em outra aba. */
export function useAppearance(): [Appearance, (a: Appearance) => void] {
  const [a, setA] = useState(DEFAULT_APPEARANCE);
  useEffect(() => {
    const read = () => setA(getAppearance());
    read();
    window.addEventListener(EVT, read); window.addEventListener("storage", read);
    return () => { window.removeEventListener(EVT, read); window.removeEventListener("storage", read); };
  }, []);
  return [a, setAppearance];
}
