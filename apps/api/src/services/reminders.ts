/* Lembretes gentis da Meta de hoje: até dois por dia, nos horários e dias escolhidos.
   Não chegam se a meta de hoje já foi feita ou se a pessoa escolheu "parar por hoje".
   O texto diz o que falta, sem culpa nem pressa. Rodado por um cron a cada 15 minutos.
   No último horário do dia, com a meta feita e nada novo no Inventário de Valor, chega a pergunta
   "Uma qualidade sua" (docs/specs/qualidade-do-dia.md). */
import { and, eq, lt, sql } from "drizzle-orm";
import { dayKey, dayPlan, qualityAnsweredToday, qualityOfDay, qualityReminder, type DayItem, type UserState } from "@desenvolva/shared";
import { schema, type Db } from "../db";
import { getContent, loadState } from "./game";
import { pushToUser, vapidKeys, type PushEnv } from "./push";

/** Hora local (minutos desde 0h) e dia da semana num fuso. */
export function localClock(tz: string, now: Date): { minutes: number; weekday: number } {
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(now); }
  catch { parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(now); }
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? "0";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { minutes: Number(get("hour")) * 60 + Number(get("minute")), weekday };
}

type R = { enabled: boolean; time: string; time2?: string; days: number[] };
const mins = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

/** Quais horários (1 e/ou 2) já foram usados no dia `today`. Formato "AAAA-MM-DD:12"; sem ":" é o formato antigo (só o 1). */
export function sentSlots(lastSent: string, today: string): Set<number> {
  const [day, slots = "1"] = lastSent.split(":");
  return day === today ? new Set([...slots].map(Number)) : new Set();
}
export const markSent = (today: string, slots: Iterable<number>) => `${today}:${[...new Set(slots)].sort().join("")}`;

/** Horários no ponto agora (janela de 2 horas, para um cron atrasado não perder o horário nem mandar de madrugada). */
export function dueSlots(r: R, tz: string, now: Date, lastSent: string): number[] {
  if (!r.enabled || !r.days.length) return [];
  const { minutes, weekday } = localClock(tz, now);
  if (!r.days.includes(weekday)) return [];
  const done = sentSlots(lastSent, dayKey(now.getTime(), tz));
  const times: [number, string | undefined][] = [[1, r.time], [2, r.time2]];
  return times.filter(([n, t]) => t && !done.has(n) && minutes >= mins(t) && minutes - mins(t) < 120).map(([n]) => n);
}

/** Compatível com a versão anterior: algum horário está no ponto? */
export const isDue = (r: R, tz: string, now: Date, lastSent: string) => dueSlots(r, tz, now, lastSent).length > 0;

/** Texto do lembrete a partir da Meta de hoje, ou null se ela já está feita. Variações estáveis no dia. */
export function reminderText(items: DayItem[], seed: number): { title: string; body: string } | null {
  if (!items.length) return { title: "Meta de hoje", body: "Seu próximo passo está te esperando, quando quiser." };
  const open = items.filter(i => !i.done);
  if (!open.length) return null;
  const next = open[0];
  const what = next.kind === "mission" ? `a missão "${next.title}"` : next.kind === "trail" ? `o passo da trilha, "${next.title}"` : next.kind === "mind" ? `uma pausa de atenção plena (${next.title})` : `a ideia do dia, "${next.title}"`;
  const done = items.length - open.length;
  const pick = (xs: string[]) => xs[seed % xs.length];
  if (!done) return {
    title: "Meta de hoje",
    body: pick([
      `Sua meta de hoje está esperando, quando quiser. Dá para começar por ${what}.`,
      `Se fizer sentido hoje, tem ${what} te esperando. Sem pressa.`,
      `Um passo pequeno para hoje, se der: ${what}. Fazer só um já conta.`
    ])
  };
  return {
    title: `Meta de hoje: ${done} de ${items.length}`,
    body: pick([
      `Você já fez ${done} de ${items.length}. Se quiser, falta ${what}. Parar por aqui também vale.`,
      `Bom caminho hoje. Se der vontade, ainda tem ${what}. Sem cobrança.`
    ])
  };
}

/** Último horário configurado do dia (o 2, se existir). */
export const lastSlot = (r: Pick<R, "time2">) => (r.time2 ? 2 : 1);

/** O que mandar agora: a Meta de hoje; se ela está feita e este é o último horário, a pergunta da qualidade
    (só se ainda não tem nada novo no Inventário de Valor hoje). null = não incomoda. */
export function pickReminder(items: DayItem[], state: Pick<UserState, "inventory" | "profile">, slots: number[], r: Pick<R, "time2">, now: Date, seed: number): { title: string; body: string } | null {
  const meta = reminderText(items, seed);
  if (meta) return meta;
  if (!slots.includes(lastSlot(r)) || qualityAnsweredToday(state, now.getTime())) return null;
  return qualityReminder(qualityOfDay(now.getTime(), state.profile.timezone));
}

/** Quantos usuários são atendidos ao mesmo tempo. Sem fila externa: lotes em paralelo dentro do próprio cron. */
export const REMINDER_BATCH = 8;

export interface ReminderRun { checked: number; due: number; sent: number; failed: number; ms: number }

export async function sendDueReminders(db: Db, env: PushEnv, now = new Date(), batch = REMINDER_BATCH): Promise<ReminderRun> {
  const t0 = Date.now();
  // limpeza das chaves da fila offline com mais de 30 dias
  await db.delete(schema.appliedRequests).where(lt(schema.appliedRequests.createdAt, new Date(now.getTime() - 30 * 864e5)));
  if (!(await vapidKeys(db, env))) return { checked: 0, due: 0, sent: 0, failed: 0, ms: Date.now() - t0 };
  const rows = await db.select({ id: schema.profiles.id, tz: schema.profiles.timezone, reminder: schema.profiles.reminder, sent: schema.profiles.reminderSent })
    .from(schema.profiles)
    .where(and(sql`(${schema.profiles.reminder}->>'enabled')::boolean = true`, sql`exists (select 1 from ${schema.pushSubscriptions} where ${schema.pushSubscriptions.userId} = ${schema.profiles.id})`));
  // só quem está no horário agora (conta feita em memória, sem tocar no banco)
  const due = rows.map(p => ({ ...p, slots: dueSlots(p.reminder, p.tz, now, p.sent) })).filter(p => p.slots.length);
  if (!due.length) return { checked: rows.length, due: 0, sent: 0, failed: 0, ms: Date.now() - t0 };
  const content = await getContent(db);
  let sent = 0, failed = 0;
  for (let i = 0; i < due.length; i += batch) {
    const results = await Promise.allSettled(due.slice(i, i + batch).map(async p => {
      const today = dayKey(now.getTime(), p.tz);
      // marca antes de enviar: se o envio falhar no meio, não repete no próximo ciclo
      await db.update(schema.profiles).set({ reminderSent: markSent(today, [...sentSlots(p.sent, today), ...p.slots]) }).where(eq(schema.profiles.id, p.id));
      const state = await loadState(db, p.id);
      const text = pickReminder(dayPlan(state, content, now.getTime()), state, p.slots, p.reminder, now, Number(today.slice(-2)) + p.slots[0] + p.id.charCodeAt(0));
      if (!text) return 0; // a meta de hoje já foi feita (e a qualidade também, ou não é o último horário): não incomoda
      return pushToUser(db, env, p.id, { ...text, url: "/", tag: "lembrete" });
    }));
    for (const r of results) {
      if (r.status === "fulfilled") sent += r.value;
      else { failed++; console.error("lembrete falhou", r.reason instanceof Error ? r.reason.message : r.reason); }
    }
  }
  return { checked: rows.length, due: due.length, sent, failed, ms: Date.now() - t0 };
}

/** "Parar por hoje": nenhum lembrete mais neste dia. */
export async function restToday(db: Db, userId: string, now = new Date()) {
  const [p] = await db.select({ tz: schema.profiles.timezone }).from(schema.profiles).where(eq(schema.profiles.id, userId));
  if (!p) return;
  await db.update(schema.profiles).set({ reminderSent: markSent(dayKey(now.getTime(), p.tz), [1, 2]) }).where(eq(schema.profiles.id, userId));
}
