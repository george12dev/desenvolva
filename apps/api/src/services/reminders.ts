/* Lembretes gentis: no máximo um por dia, no horário escolhido, só nos dias escolhidos,
   e nunca se a pessoa já praticou hoje. Rodado por um cron a cada 15 minutos. */
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { dayKey } from "@desenvolva/shared";
import { schema, type Db } from "../db";
import { pushEnabled, pushToUser, type PushEnv } from "./push";

const MESSAGES = [
  "Se fizer sentido hoje, tem um passo pequeno te esperando.",
  "Um minuto para você, se quiser. Sem pressa e sem cobrança.",
  "Que tal uma prática curta hoje? Fazer, trocar ou deixar para depois, tudo vale.",
  "Passando para lembrar que seu próximo passo está lá, quando você quiser."
];

/** Hora local (minutos desde 0h) e dia da semana num fuso. */
export function localClock(tz: string, now: Date): { minutes: number; weekday: number } {
  let parts: Intl.DateTimeFormatPart[];
  try { parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(now); }
  catch { parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23" }).formatToParts(now); }
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? "0";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { minutes: Number(get("hour")) * 60 + Number(get("minute")), weekday };
}

/** O lembrete está no horário? Janela de 2 horas, para um cron atrasado não perder o dia nem mandar de madrugada. */
export function isDue(r: { enabled: boolean; time: string; days: number[] }, tz: string, now: Date, lastSent: string): boolean {
  if (!r.enabled || !r.days.length) return false;
  const { minutes, weekday } = localClock(tz, now);
  if (!r.days.includes(weekday)) return false;
  if (lastSent === dayKey(now.getTime(), tz)) return false;
  const [h, m] = r.time.split(":").map(Number);
  const target = h * 60 + m;
  return minutes >= target && minutes - target < 120;
}

export async function sendDueReminders(db: Db, env: PushEnv, now = new Date()): Promise<{ checked: number; sent: number }> {
  // limpeza das chaves da fila offline com mais de 30 dias
  await db.delete(schema.appliedRequests).where(lt(schema.appliedRequests.createdAt, new Date(now.getTime() - 30 * 864e5)));
  if (!pushEnabled(env)) return { checked: 0, sent: 0 };
  const rows = await db.select({ id: schema.profiles.id, tz: schema.profiles.timezone, reminder: schema.profiles.reminder, sent: schema.profiles.reminderSent })
    .from(schema.profiles)
    .where(and(sql`(${schema.profiles.reminder}->>'enabled')::boolean = true`, sql`exists (select 1 from ${schema.pushSubscriptions} where ${schema.pushSubscriptions.userId} = ${schema.profiles.id})`));
  let sent = 0;
  for (const p of rows) {
    if (!isDue(p.reminder, p.tz, now, p.sent)) continue;
    const today = dayKey(now.getTime(), p.tz);
    await db.update(schema.profiles).set({ reminderSent: today }).where(eq(schema.profiles.id, p.id));
    // já praticou hoje? então não incomoda
    const since = new Date(now.getTime() - 24 * 3600e3);
    const recent = await db.select({ ts: schema.xpTransactions.ts }).from(schema.xpTransactions)
      .where(and(eq(schema.xpTransactions.userId, p.id), gte(schema.xpTransactions.ts, since)));
    if (recent.some(r => dayKey(r.ts.getTime(), p.tz) === today)) continue;
    const body = MESSAGES[(now.getUTCDate() + p.id.charCodeAt(0)) % MESSAGES.length];
    sent += await pushToUser(db, env, p.id, { title: "DESENVOLVA", body, url: "/", tag: "lembrete" });
  }
  return { checked: rows.length, sent };
}
