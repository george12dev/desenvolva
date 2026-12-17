/* O que o app precisa para outras pessoas usarem: aceite de dados sensíveis (LGPD), canal com o responsável,
   contagem anônima de uso e o recomeço sem culpa para quem passou uns dias fora. */
import { z } from "zod";
import { dayKey } from "./rules";
import { dayNumber } from "./day-plan";
import type { UserState } from "./types";

/* ---------- aceite (LGPD, art. 11: dados de saúde pedem consentimento específico e destacado) ---------- */
/** Versão do texto do aceite. Mudou o texto de forma relevante? Suba o número e todos aceitam de novo. */
export const CONSENT_VERSION = 1;
export const consentInput = z.object({ version: z.literal(CONSENT_VERSION) });
/** Precisa aceitar (de novo) antes de usar o app. */
export const needsConsent = (p: { consentAt?: number | null; consentVersion?: number | null }) =>
  !p.consentAt || (p.consentVersion ?? 0) < CONSENT_VERSION;

/* ---------- falar com o responsável (sem mostrar e-mail) ---------- */
export const CONTACT_TOPICS = {
  dados: "Meus dados (acesso, correção, exclusão)",
  problema: "Algo não funciona",
  sugestao: "Sugestão",
  outro: "Outro assunto"
} as const;
export type ContactTopic = keyof typeof CONTACT_TOPICS;
export const contactInput = z.object({
  topic: z.enum(Object.keys(CONTACT_TOPICS) as [ContactTopic, ...ContactTopic[]]),
  message: z.string().trim().min(5, "Escreva um pouco mais").max(4000),
  /** Para quem não está conectado: e-mail para resposta (opcional). Conectado, a resposta vai para o e-mail da conta. */
  replyTo: z.string().trim().email("E-mail inválido").max(200).optional().or(z.literal("")),
  /** Campo-isca escondido: gente não preenche, robô sim. */
  website: z.string().max(200).optional()
});
export type ContactInput = z.infer<typeof contactInput>;

/* ---------- contagem anônima de uso ---------- */
/** Telas e botões principais contados. Só nomes desta lista são aceitos (nada livre, nada que identifique). */
export const USAGE_EVENTS = [
  // um por aparelho por dia: quantos aparelhos abriram o app (sem saber quais)
  "app:dia",
  // telas
  "tela:hoje", "tela:mapa", "tela:treinar", "tela:laboratorio", "tela:personagem", "tela:evolucao", "tela:perfil",
  // Hoje
  "hoje:item:mission", "hoje:item:npc", "hoje:item:mind", "hoje:item:idea", "hoje:item:trail", "trilha:comecar", "trilha:pausar", "trilha:repetir",
  "hoje:como-foi", "hoje:porta:situacao", "hoje:porta:desafio", "hoje:porta:kit", "hoje:sugestao",
  "hoje:mais-uma", "hoje:parar", "hoje:outra-sugestao", "hoje:escolher-outra",
  "escada:aberta", "escada:escolhida", "escada:subir",
  "hoje:kit", "hoje:area", "topo:kit", "recomeco:visto", "recomeco:pausa", "recomeco:tarefa", "recomeco:meta-completa",
  // outros
  "modo-jogo:ligado", "monstro:pergunta-vista", "contato:enviado",
  "quinzena:respondida", "quinzena:agora-nao", "diario:pdf",
  "humor:aberto", "humor:registrado", "humor:sugestao",
  "qualidade:respondida", "qualidade:hoje-nao"
] as const;
export type UsageEvent = (typeof USAGE_EVENTS)[number];
export const usageInput = z.object({ events: z.array(z.enum(USAGE_EVENTS)).min(1).max(50) });
/** Tela contada para cada caminho do app (os que não estão aqui não contam). */
export const USAGE_SCREEN: Record<string, UsageEvent> = {
  "/": "tela:hoje", "/mapa/": "tela:mapa", "/treinar/": "tela:treinar", "/laboratorio/": "tela:laboratorio",
  "/jornada/": "tela:personagem", "/evolucao/": "tela:evolucao", "/perfil/": "tela:perfil"
};

/* ---------- recomeço sem culpa ---------- */
/** Dias sem nenhum registro a partir dos quais a Meta de hoje vira uma versão curta. */
export const COMEBACK_DAYS = 3;
/** Quem já praticou alguma vez e está há COMEBACK_DAYS dias ou mais sem nenhum registro (e nada hoje) ganha
    uma volta curta. Devolve quantos dias, só para a regra; a tela nunca mostra o número ("sem mostrar o que perdeu"). */
export function comeback(s: UserState, now = Date.now()): { days: number } | null {
  const tz = s.profile.timezone;
  let last = 0;
  for (const t of s.xp) if (t.ts > last && t.ts <= now) last = t.ts;
  if (!last) return null; // nunca praticou: é começo, não recomeço
  if (dayKey(last, tz) === dayKey(now, tz)) return null;
  const days = dayNumber(now, tz) - dayNumber(last, tz);
  return days >= COMEBACK_DAYS ? { days } : null;
}
