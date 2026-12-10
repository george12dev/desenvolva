/* Monta o objeto Content a partir dos itens do banco, com fallback para o seed. */
import { SEED } from "./seed";
import type { Activity, CatalogBook, Content, ContentType, Lesson, Practice, Stoic } from "./types";

export interface ContentRow { id: string; type: ContentType; data: unknown; sort: number; active: boolean }

/** Itens iniciais para popular content_items. */
export function seedItems(): ContentRow[] {
  const rows: ContentRow[] = [];
  const push = (type: ContentType, list: { id: string }[]) => list.forEach((data, i) => rows.push({ id: data.id, type, data, sort: i, active: true }));
  push("activity", SEED.ACTIVITIES);
  push("practice", SEED.MINDFULNESS);
  push("lesson", SEED.LESSONS);
  push("stoic", SEED.STOIC);
  push("book", SEED.BOOKS);
  push("reflection", SEED.REFLECTIONS.map((text, i) => ({ id: "r" + (i + 1), text })));
  push("safety", SEED.SAFETY_SUGGESTIONS.map((text, i) => ({ id: "sg" + (i + 1), text })));
  return rows;
}

export function buildContent(rows: ContentRow[] | null): Content {
  const of = <T>(type: ContentType, fallback: T[]): T[] => {
    if (!rows || !rows.some(r => r.type === type)) return fallback;
    return rows.filter(r => r.type === type && r.active).sort((a, b) => a.sort - b.sort).map(r => r.data as T);
  };
  return {
    skills: SEED.SKILLS,
    xpTypes: SEED.XP_TYPES,
    levels: SEED.LEVELS,
    regions: SEED.REGIONS,
    contexts: SEED.CONTEXTS,
    activities: of<Activity>("activity", SEED.ACTIVITIES),
    practices: of<Practice>("practice", SEED.MINDFULNESS),
    lessons: of<Lesson>("lesson", SEED.LESSONS),
    stoic: of<Stoic>("stoic", SEED.STOIC),
    inventoryCats: SEED.INVENTORY_CATS,
    reflections: of<{ text: string }>("reflection", SEED.REFLECTIONS.map(text => ({ text }))).map(r => r.text),
    safetySuggestions: of<{ text: string }>("safety", SEED.SAFETY_SUGGESTIONS.map(text => ({ text }))).map(r => r.text),
    books: of<CatalogBook>("book", SEED.BOOKS),
    achievements: SEED.ACHIEVEMENTS,
    principle: SEED.PRINCIPLE
  };
}
