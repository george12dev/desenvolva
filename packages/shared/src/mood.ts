/* Como estou agora (spec docs/specs/como-estou-agora.md): ansiedade de 0 a 10 e humor opcional (1 a 5),
   quantas vezes a pessoa quiser no dia. Regras: nunca dá XP, não tem sequência nem cobrança, e o texto
   nunca diz que o objetivo é baixar a ansiedade. A sugestão depende só da ansiedade. */
import { dayKey } from "./rules";
import type { XpTx } from "./types";

export interface Mood { id: string; ts: number; anxiety: number; mood: number | null }

/** Evita toque repetido sem querer; ninguém precisa de mais que isso num dia. */
export const MOOD_DAY_MAX = 30;
export const MOOD_SCALE: [low: string, high: string] = ["0 · calmo", "10 · muito ansioso"];
/** Humor de 1 a 5, em carinhas. */
export const MOOD_FACES: { v: number; face: string; label: string }[] = [
  { v: 1, face: "😣", label: "Muito mal" }, { v: 2, face: "🙁", label: "Mal" }, { v: 3, face: "😐", label: "Mais ou menos" },
  { v: 4, face: "🙂", label: "Bem" }, { v: 5, face: "😄", label: "Muito bem" }
];
export const moodFace = (v: number | null) => MOOD_FACES.find(f => f.v === v) ?? null;

export type MoodLevel = "baixa" | "media" | "alta";
export const moodLevel = (anxiety: number): MoodLevel => anxiety <= 3 ? "baixa" : anxiety <= 6 ? "media" : "alta";

export interface MoodTip {
  level: MoodLevel;
  title: string;
  text: string;
  /** meta: volta para a meta de hoje · kit: abre o Kit · respirar: pausa "Respirar" de 3 min. */
  action: "meta" | "kit" | "respirar";
  button: string;
  /** Frase de apoio: só depois de 3 registros altos seguidos (não é diagnóstico). */
  support: boolean;
}

const DAY = 864e5;
/** Do mais novo para o mais antigo; no empate de horário, o registrado depois vem antes. */
const newestFirst = (moods: Mood[]) => [...moods].reverse().sort((a, b) => b.ts - a.ts);
export const MOOD_HIGH = 8;
export const SUPPORT_TEXT = "Tem pesado bastante nos últimos registros. Conversar com um psicólogo pode ajudar, e o app continua aqui como apoio. Em sofrimento intenso, ligue 188 (CVV, grátis, 24 horas).";

/** Os 3 últimos registros, em até 3 dias, foram 8 ou mais? */
export function needsSupport(moods: Mood[], now = Date.now()): boolean {
  const last = newestFirst(moods).slice(0, 3);
  return last.length === 3 && last.every(m => m.anxiety >= MOOD_HIGH && now - m.ts <= 3 * DAY);
}

/** UMA sugestão para o registro mais novo. */
export function moodTip(moods: Mood[], now = Date.now()): MoodTip | null {
  const last = newestFirst(moods)[0];
  if (!last) return null;
  const level = moodLevel(last.anxiety);
  const support = needsSupport(moods, now);
  if (level === "baixa") return { level, support, action: "meta", button: "Ver a meta de hoje",
    title: "Bom momento para seguir a meta de hoje", text: "Se a meta já está feita, tudo bem parar por aqui." };
  if (level === "media") return { level, support, action: "kit", button: "Abrir o Kit",
    title: "Uma técnica do Kit pode ajudar", text: "Escolha o que está acontecendo e faça só uma coisa. Dá para seguir o dia com a ansiedade junto." };
  return { level, support, action: "respirar", button: "Respirar 3 minutos",
    title: "Primeiro, respirar", text: "Solte o ar mais devagar do que puxou. A ansiedade sobe e desce sozinha; você não precisa resolver nada agora." };
}

/** Registros de hoje, do mais antigo para o mais novo. */
export function todayMoods(moods: Mood[], now = Date.now(), tz?: string): Mood[] {
  const k = dayKey(now, tz);
  return moods.filter(m => dayKey(m.ts, tz) === k).sort((a, b) => a.ts - b.ts);
}

const avg = (xs: number[]) => xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null;
const fmt = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

export interface MoodDay { key: string; ts: number; avg: number | null; n: number; practices: number }

/** Últimos 7 dias (hoje por último): média da ansiedade, registros e práticas do dia. Práticas só mostram, não explicam. */
export function moodWeek(moods: Mood[], xp: XpTx[], now = Date.now(), tz?: string): MoodDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const ts = now - (6 - i) * DAY, key = dayKey(ts, tz);
    const xs = moods.filter(m => dayKey(m.ts, tz) === key).map(m => m.anxiety);
    const practices = new Set(xp.filter(t => t.src !== "read" && dayKey(t.ts, tz) === key).map(t => t.src + t.ref)).size;
    return { key, ts, avg: avg(xs), n: xs.length, practices };
  });
}

/** Média desta semana ao lado da anterior, em texto neutro. */
export function moodWeekText(moods: Mood[], now = Date.now()): string {
  const span = (from: number, to: number) => avg(moods.filter(m => m.ts > now - from * DAY && m.ts <= now - to * DAY).map(m => m.anxiety));
  const cur = span(7, 0), prev = span(14, 7);
  if (cur == null) return "Sem registros nesta semana. Registre no Hoje, em “Como você está agora?”, quando quiser.";
  if (prev == null) return `Média da ansiedade nesta semana: ${fmt(cur)} de 10. Com mais uma semana, dá para comparar.`;
  return `Média da ansiedade nesta semana: ${fmt(cur)} de 10. Na semana anterior: ${fmt(prev)}. Variar é normal; não é nota.`;
}
