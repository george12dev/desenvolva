/* Árvore de habilidades: cada habilidade é uma técnica real de prática.
   - Desbloquear custa 1 ponto (níveis 1 e 2).
   - Aprofundar custa 1 ponto no nível 3 e outro no nível 5, e só fica disponível com uso real da técnica.
   - O nível sobe pelo uso: contamos as práticas já registradas que treinam aquela técnica.
   Nada aqui mexe em XP: habilidades são um retrato do que você treina e liberam variações mais profundas. */
import type { AreaId } from "./rpg";
import type { UserState } from "./types";
import { MORE_ACTIVITY_SKILL } from "./seed-more";
import { AREA_ACTIVITY_SKILL } from "./seed-areas";

/** De onde vem o uso de uma técnica (registros que já existem no app). */
export type UseRule =
  | { k: "act"; ids: string[] }
  | { k: "mind"; ids: string[] }
  | { k: "read"; ids: string[] }
  | { k: "exp"; only?: "safety" | "tested" | "all" }
  | { k: "safetyAct" }
  | { k: "journal" }
  | { k: "inv" }
  | { k: "thought" };

export interface RpgSkill {
  id: string; area: AreaId; name: string;
  /** O que é a técnica, em uma frase. */
  desc: string;
  /** Uma variação mais profunda por nível (1 a 5). */
  levels: [string, string, string, string, string];
  uses: UseRule[];
  /** Quando usar no dia a dia: a situação que pede a técnica (completa "Use quando…"). */
  when: string;
  /** Um exemplo curto e genérico, que serve para muitas situações. */
  example: string;
  /** Todos os exemplos (o primeiro é `example`), para a folha da técnica no Kit. */
  examples: string[];
  /** Onde praticar no app. */
  practice: { kind: "activity" | "mind" | "stoic" | "lab" | "habit" | "inventory" | "journal" | "thought"; id?: string };
}

/** Quando usar cada técnica fora do app, com um exemplo que serve para muitas situações. */
const WHEN: Record<string, [string, string]> = {
  cronista: ["você se pegar se checando num lugar com gente", "Na fila ou na espera, note três cores ao seu redor."],
  foco: ["a cabeça for para “como estou parecendo” enquanto faz algo", "No mercado, volte a atenção para a lista e para o que está pegando."],
  escuta: ["perceber que está ensaiando o que vai dizer numa conversa", "Guarde a última frase que a pessoa disse e responda a ela."],
  ancora: ["a ansiedade subir ou a mente disparar", "Três respirações lentas antes de entrar num lugar."],
  rotular: ["um pensamento crítico aparecer forte", "Diga para si: “lá vem o pensamento de que vão me julgar”."],
  varredura: ["o corpo estiver tenso e você não souber bem por quê", "Note os pés no chão por dez segundos."],
  onda: ["vier um desconforto forte e a vontade for de fugir", "Diga “posso sentir isso e continuar” e siga com o que estava fazendo."],
  dicotomia: ["estiver preocupado com algo que ainda vai acontecer", "Pergunte: “o que disso depende de mim?” e faça só essa parte."],
  cima: ["acabar de passar por um momento constrangedor", "Pergunte: “isso vai importar daqui a um ano?”"],
  noite: ["o dia estiver terminando, antes de dormir", "Responda: “o que fiz hoje que valeu a pena?”"],
  premeditatio: ["tiver um compromisso que te deixa ansioso", "Nomeie uma coisa que pode dar errado e o que você faria se acontecesse."],
  experimento: ["tiver certeza de que algo vai dar errado", "Escreva o que você acha que vai acontecer e teste numa versão pequena da situação."],
  escudo: ["notar que está se protegendo (celular, ensaio, ficar no canto)", "Deixe o celular no bolso por um minuto enquanto espera."],
  previsao: ["estiver preocupado antes de uma situação", "Dê uma nota de 0 a 100 para o medo antes e de novo depois."],
  pergunta: ["a conversa travar ou você não souber o que dizer", "Pergunte: “e como foi isso?”"],
  revelacao: ["só o outro estiver falando e você quiser participar", "Diga um gosto seu: uma comida, uma série, um lugar."],
  assunto: ["estiver perto de alguém em silêncio, numa fila ou espera", "Comente algo do lugar: o tempo, a demora, a música."],
  semensaio: ["perceber que está ensaiando uma frase ou repassando uma conversa", "Diga o comentário curto do jeito que vier."],
  imperfeicao: ["sentir vontade de deixar tudo perfeito antes de aparecer", "Deixe um detalhe pequeno como está e siga."],
  inventario: ["a autoestima estiver baixa ou antes de algo difícil", "Anote uma qualidade sua, mesmo pequena."],
  compaixao: ["acabar de errar ou passar vergonha", "Pergunte: “o que eu diria a um amigo agora?” e diga isso a si."]
};

/** Mais exemplos por técnica (George pediu mais exemplos no Kit). Genéricos: servem para muitas situações. */
const MORE_EXAMPLES: Record<string, [string, string]> = {
  cronista: ["Num café, repare em um som de fundo e em uma textura.", "Chegando numa festa, procure três objetos da mesma cor."],
  foco: ["Numa reunião, anote uma palavra do que está sendo dito.", "Comendo com alguém, preste atenção no gosto da comida."],
  escuta: ["Guarde a palavra principal do que a pessoa disse.", "Antes de responder, pergunte algo sobre o que ela acabou de contar."],
  ancora: ["Solte o ar mais devagar do que puxou, três vezes.", "No corredor ou no banheiro, um minuto só respirando antes de voltar."],
  rotular: ["“Estou tendo o pensamento de que falei besteira.”", "Dê um apelido ao pensamento, como “o crítico”, e diga: “oi, crítico”."],
  varredura: ["Solte os ombros e a mandíbula, um de cada vez.", "Note onde o corpo encosta na cadeira."],
  onda: ["Dê uma nota de 0 a 10 para o desconforto e veja ela mudar em alguns minutos.", "Diga: “isso é desconfortável, não é perigoso”."],
  dicotomia: ["Antes da entrevista: depende de mim chegar no horário e responder com calma.", "Numa folha, faça duas colunas: “depende de mim” e “não depende”."],
  cima: ["Pense: quantas vezes você lembra do erro de outra pessoa?", "Imagine a cena vista de longe, como num filme."],
  noite: ["Anote uma coisa que você enfrentou hoje, mesmo pequena.", "Lembre um momento do dia em que esteve presente."],
  premeditatio: ["Se der branco, eu digo: “um segundo, perdi a ideia”.", "Se ninguém falar comigo, eu puxo assunto com uma pessoa."],
  experimento: ["Medo: “se eu perguntar, vão rir”. Teste com uma pergunta simples.", "Depois, anote o que aconteceu de verdade."],
  escudo: ["Entre numa sala sem conferir a roupa no reflexo.", "Numa conversa, fale sem planejar a frase seguinte."],
  previsao: ["Antes da ligação: medo 70. Depois: medo 30.", "Escreva o pior que imagina e confira depois se aconteceu."],
  pergunta: ["“O que você mais gosta nisso?”", "“Como você começou com isso?”"],
  revelacao: ["“É a minha primeira vez aqui.”", "Conte uma coisa simples que você fez no fim de semana."],
  assunto: ["“Você sabe se aqui costuma demorar?”", "“Esse livro é bom? Estava pensando em ler.”"],
  semensaio: ["Mande a mensagem sem reler cinco vezes.", "Responda “bom dia” do jeito que sair."],
  imperfeicao: ["Envie o e-mail com uma vírgula fora do lugar.", "Saia de casa com o cabelo do jeito que está."],
  inventario: ["Lembre algo difícil que você já conseguiu fazer.", "Escreva uma coisa que alguém já elogiou em você."],
  compaixao: ["Coloque a mão no peito e diga: “foi difícil, e tudo bem”.", "Fale consigo no mesmo tom que falaria com um amigo."]
};

/** Tarefas novas (seed-more) que também contam como uso de cada técnica. */
const MORE_USES: Record<string, string[]> = {};
for (const [act, sk] of Object.entries({ ...MORE_ACTIVITY_SKILL, ...AREA_ACTIVITY_SKILL })) (MORE_USES[sk] ??= []).push(act);

const S = (id: string, area: AreaId, name: string, desc: string, levels: RpgSkill["levels"], uses: UseRule[], practice: RpgSkill["practice"]): RpgSkill =>
  ({ id, area, name, desc, levels, uses: MORE_USES[id] ? [...uses, { k: "act", ids: MORE_USES[id]! }] : uses, when: WHEN[id]![0], example: WHEN[id]![1], examples: [WHEN[id]![1], ...(MORE_EXAMPLES[id] ?? [])], practice });

export const SKILLS: RpgSkill[] = [
  S("cronista", "atencao", "Olhar de Cronista", "Descrever o ambiente como um cronista: cores, sons, detalhes, em vez de checar a si mesmo.", [
    "Note três detalhes do lugar onde você está.",
    "Escolha um sentido por vez: só cores, depois só sons.",
    "Descreva mentalmente a cena como se fosse narrar para alguém.",
    "Faça isso num lugar com mais gente, por alguns minutos.",
    "Use o olhar de cronista no meio de uma conversa, por alguns segundos, e volte para o assunto."
  ], [{ k: "act", ids: ["a6", "a1", "a4"] }, { k: "mind", ids: ["m3", "m5"] }], { kind: "activity", id: "a6" }),
  S("foco", "atencao", "Foco na Tarefa", "Colocar a atenção no que você está fazendo, não em como está parecendo.", [
    "Numa tarefa simples, perceba quando a atenção vai para você e volte.",
    "Conte quantas vezes voltou, sem se julgar.",
    "Faça uma tarefa em público, como compras, com foco total nela.",
    "Mantenha o foco na tarefa mesmo sabendo que alguém pode estar olhando.",
    "Use o foco na tarefa numa situação que antes você evitava."
  ], [{ k: "act", ids: ["a2", "a3"] }, { k: "read", ids: ["s5"] }], { kind: "activity", id: "a2" }),
  S("escuta", "atencao", "Escuta Ativa", "Ouvir com curiosidade, guardando a última frase do outro em vez do próprio roteiro.", [
    "Numa conversa, repita mentalmente a última frase que ouviu.",
    "Note uma palavra que a pessoa usou e que chamou sua atenção.",
    "Faça uma pergunta que nasce do que foi dito, não do seu ensaio.",
    "Pratique numa conversa em grupo, acompanhando quem fala.",
    "Resuma em voz alta o que entendeu, com naturalidade."
  ], [{ k: "act", ids: ["a3", "e5"] }], { kind: "activity", id: "a3" }),

  S("ancora", "mindful", "Respiração Âncora", "Usar a respiração como ponto de retorno quando a mente se distrai.", [
    "Três respirações notando só o ar entrando e saindo.",
    "Escolha um ponto fixo: narinas, peito ou barriga.",
    "Use a âncora por alguns segundos antes de entrar num lugar.",
    "Volte para a âncora no meio de uma situação social, sem ninguém perceber.",
    "Ancore e depois abra a atenção para o ambiente inteiro."
  ], [{ k: "mind", ids: ["m1"] }], { kind: "mind", id: "m1" }),
  S("rotular", "mindful", "Rotular Pensamentos", "Notar um pensamento como pensamento: “lá vem o crítico”, em vez de tratá-lo como fato.", [
    "Diga mentalmente “um pensamento” quando um surgir.",
    "Dê um nome curto ao tipo de pensamento.",
    "Registre um pensamento e o padrão por trás dele.",
    "Rotule no momento, durante uma situação social.",
    "Rotule com bom humor: “oi, Vidente do Desastre, já conheço você”."
  ], [{ k: "mind", ids: ["m4"] }, { k: "thought" }], { kind: "mind", id: "m4" }),
  S("varredura", "mindful", "Varredura Corporal", "Percorrer o corpo com atenção curiosa, sem precisar mudar nada.", [
    "Note os pés no chão por alguns segundos.",
    "Percorra o corpo dos pés à cabeça devagar.",
    "Dê nome simples às sensações: aperto, calor, peso.",
    "Faça uma varredura curta antes de uma situação que gera ansiedade.",
    "Use a varredura depois da situação, sem replay, só notando o corpo."
  ], [{ k: "mind", ids: ["m2"] }], { kind: "mind", id: "m2" }),
  S("onda", "mindful", "Surfar a Onda", "Fazer espaço para uma sensação desconfortável e deixar que ela suba e desça sozinha.", [
    "Lembre de algo levemente desconfortável e note onde aparece no corpo.",
    "Respire em direção à sensação, sem tentar desfazer.",
    "Diga “posso sentir isso e continuar”.",
    "Surfe a onda durante uma situação real, por alguns segundos.",
    "Continue a ação mesmo com a onda alta, e observe ela baixar."
  ], [{ k: "mind", ids: ["m6"] }], { kind: "mind", id: "m6" }),

  S("dicotomia", "estoico", "Dicotomia do Controle", "Separar o que depende de você do que não depende, e investir só no primeiro.", [
    "Liste uma preocupação e marque o que está sob seu controle.",
    "Antes de um evento, escreva duas colunas: meu e não meu.",
    "Escolha uma ação concreta só com o que é seu.",
    "Solte a opinião dos outros da lista do que você controla.",
    "Use a pergunta “isso depende de mim?” no meio da situação."
  ], [{ k: "act", ids: ["f1"] }, { k: "read", ids: ["s1"] }], { kind: "activity", id: "f1" }),
  S("cima", "estoico", "Visão de Cima", "Ver a situação de longe, como num mapa, para devolver o tamanho real às coisas.", [
    "Imagine a cena vista do teto da sala.",
    "Afaste mais: do alto do prédio, da cidade.",
    "Pergunte: isso vai importar daqui a um ano?",
    "Use a visão de cima logo depois de um momento constrangedor.",
    "Use antes de uma situação difícil, e depois aja mesmo assim."
  ], [{ k: "read", ids: ["s4", "s6", "s2"] }], { kind: "stoic", id: "s4" }),
  S("noite", "estoico", "Revisão da Noite", "Revisar o dia com curiosidade e sem tribunal: o que fiz, o que aprendi, o que tento amanhã.", [
    "Responda uma pergunta: o que fiz hoje que valeu a pena?",
    "Note um momento difícil sem se julgar.",
    "Escreva um aprendizado do dia.",
    "Escolha uma pequena tentativa para amanhã.",
    "Revise a semana inteira, procurando padrões, não culpados."
  ], [{ k: "act", ids: ["f2"] }, { k: "read", ids: ["s8"] }], { kind: "activity", id: "f2" }),
  S("premeditatio", "estoico", "Premeditatio", "Planejar com antecedência: imaginar o obstáculo e decidir como agir, sem ficar remoendo.", [
    "Antes de um evento, nomeie uma coisa que pode dar errado.",
    "Escreva o que você faria se acontecesse.",
    "Transforme o plano num experimento pequeno.",
    "Note a diferença entre planejar (uma vez) e remoer (em loop).",
    "Planeje, aja e depois compare o plano com o que aconteceu."
  ], [{ k: "exp", only: "all" }, { k: "read", ids: ["s7"] }], { kind: "lab" }),

  S("experimento", "experimento", "Experimento Comportamental", "Testar um medo na vida real e comparar com o que aconteceu.", [
    "Escreva o que você acha que vai acontecer e o quanto acredita nisso.",
    "Planeje um experimento pequeno e possível.",
    "Faça o experimento e registre os fatos.",
    "Compare o que imaginou com o que aconteceu, sem se julgar.",
    "Desenhe experimentos em sequência, cada um um pouco maior."
  ], [{ k: "exp", only: "all" }], { kind: "lab" }),
  S("escudo", "experimento", "Largar o Escudo", "Soltar um comportamento de segurança (celular, ensaio, evitar olhar) e ver o que acontece.", [
    "Identifique um escudo que você usa.",
    "Note quando ele aparece, sem mudar nada ainda.",
    "Solte o escudo por alguns segundos numa situação leve.",
    "Solte o escudo numa situação um pouco mais difícil.",
    "Faça um experimento inteiro sem o escudo."
  ], [{ k: "exp", only: "safety" }, { k: "safetyAct" }], { kind: "habit" }),
  S("previsao", "experimento", "Teste de Previsão", "Dar uma nota ao medo antes e depois, para ver o quanto ele acerta.", [
    "Dê uma nota de 0 a 100 para o quanto acredita no medo.",
    "Depois do experimento, dê a nota de novo.",
    "Separe o que viu do que imaginou.",
    "Procure o medo que mais se repete e teste de novo.",
    "Revise vários testes juntos e veja a tendência."
  ], [{ k: "exp", only: "tested" }], { kind: "lab" }),

  S("pergunta", "conversa", "Pergunta Aberta", "Fazer perguntas que convidam o outro a contar, em vez de responder sim ou não.", [
    "Faça uma pergunta simples a um atendente.",
    "Troque uma pergunta fechada por uma aberta: “como foi?”.",
    "Faça uma pergunta de acompanhamento sobre o que a pessoa disse.",
    "Use perguntas abertas numa conversa em grupo.",
    "Deixe a conversa ir para onde a pergunta levar."
  ], [{ k: "act", ids: ["e1", "a3"] }], { kind: "activity", id: "e1" }),
  S("revelacao", "conversa", "Autorrevelação Pequena", "Compartilhar algo pequeno sobre você, como uma opinião ou um gosto.", [
    "Diga uma preferência simples: um filme, uma comida.",
    "Dê uma opinião curta numa conversa.",
    "Conte algo pequeno que aconteceu no seu dia.",
    "Discorde com calma de algo pequeno.",
    "Compartilhe algo um pouco mais pessoal com alguém de confiança."
  ], [{ k: "act", ids: ["e3"] }], { kind: "activity", id: "e3" }),
  S("assunto", "conversa", "Puxar Assunto", "Começar uma conversa curta a partir do ambiente ou do momento.", [
    "Comente algo do ambiente com alguém.",
    "Puxe assunto com uma pergunta sobre o lugar.",
    "Inicie uma conversa curta e encerre com naturalidade.",
    "Entre numa conversa em grupo com uma fala.",
    "Puxe assunto com alguém que você ainda não conhece bem."
  ], [{ k: "act", ids: ["e4", "e5"] }], { kind: "activity", id: "e4" }),

  S("semensaio", "esponta", "Sem Ensaio", "Falar e agir sem ensaiar antes nem repassar depois.", [
    "Faça um comentário curto sem ensaiar.",
    "Escolha algo sem pedir opinião.",
    "Depois de uma conversa, note o impulso de replay e solte.",
    "Fale numa reunião ou grupo sem preparar a frase.",
    "Passe um dia inteiro trocando ensaio por tentativa."
  ], [{ k: "act", ids: ["e2", "e8", "e9"] }], { kind: "activity", id: "e2" }),
  S("imperfeicao", "esponta", "Imperfeição Deliberada", "Fazer algo pequeno de propósito sem perfeição, para ver que o mundo segue. Sempre opcional e gentil.", [
    "Deixe um detalhe pequeno sem ajustar.",
    "Cante junto uma música, mesmo desafinando.",
    "Faça algo sem disfarçar que é iniciante.",
    "Dance uma música inteira.",
    "Escolha uma imperfeição que antes você esconderia e deixe aparecer."
  ], [{ k: "act", ids: ["e6", "e7", "a5"] }], { kind: "activity", id: "e6" }),

  S("inventario", "estima", "Inventário de Valor", "Registrar qualidades, atitudes e momentos de autorrespeito que não dependem de aprovação.", [
    "Anote uma qualidade sua.",
    "Anote um momento recente de autorrespeito.",
    "Preencha uma categoria que ainda está vazia.",
    "Releia o inventário antes de uma situação difícil.",
    "Anote algo além da aparência e da aprovação dos outros."
  ], [{ k: "inv" }, { k: "act", ids: ["d1"] }], { kind: "inventory" }),
  S("compaixao", "estima", "Autocompaixão", "Falar consigo como falaria com um amigo, especialmente depois de um tropeço.", [
    "Note uma frase dura que você disse a si mesmo.",
    "Reescreva a frase como diria a um amigo.",
    "Escreva uma carta curta de autocompaixão.",
    "Pratique logo depois de um momento constrangedor.",
    "Use a autocompaixão para tentar de novo, não para desistir."
  ], [{ k: "act", ids: ["d2", "d3"] }, { k: "journal" }], { kind: "activity", id: "d2" })
];
export const SKILL_BY_ID: Record<string, RpgSkill> = Object.fromEntries(SKILLS.map(s => [s.id, s]));

/** Atividades que não contam uso de nenhuma técnica, mas preparam uma (planejar um experimento). */
const STEP_FALLBACK: Record<string, string> = { c1: "premeditatio" };

/** A técnica da árvore que um passo do dia treina: a que usa o passo como prática principal, senão a
    primeira que conta esse registro. Experimentos treinam "Experimento Comportamental". Chefes ficam de fora. */
export function skillOfStep(kind: string, id: string): RpgSkill | null {
  if (kind === "experiment" || kind === "lab") return SKILL_BY_ID.experimento ?? null;
  const k = kind === "mind" ? "mind" : kind === "activity" || kind === "quest" ? "act" : null;
  if (!k) return null;
  if (k === "act" && STEP_FALLBACK[id]) return SKILL_BY_ID[STEP_FALLBACK[id]] ?? null;
  const pk = k === "mind" ? "mind" : "activity";
  return SKILLS.find(s => s.practice.kind === pk && s.practice.id === id)
    ?? SKILLS.find(s => s.uses.some(u => u.k === k && u.ids.includes(id)))
    ?? null;
}

/** Usos necessários para cada nível (1 a 5). */
export const SKILL_USES = [0, 3, 8, 15, 25] as const;
/** Nível máximo permitido por pontos investidos (1 = desbloqueada, 2 = aprofundada no 3, 3 = aprofundada no 5). */
export const TIER_MAX = [0, 2, 4, 5] as const;
/** Usos exigidos para comprar cada etapa (desbloquear, aprofundar no 3, aprofundar no 5). */
export const TIER_NEEDS = [0, 0, SKILL_USES[2], SKILL_USES[4]] as const;

type UseState = Pick<UserState, "completions" | "mindfulness" | "reads" | "experiments" | "journal" | "inventory"> & { rpg?: { skills?: unknown; thoughts?: unknown[] } };

export function skillUses(s: UseState, skill: RpgSkill): number {
  let n = 0;
  for (const r of skill.uses) {
    if (r.k === "act") n += s.completions.filter(c => r.ids.includes(c.activityId)).length;
    else if (r.k === "mind") n += s.mindfulness.filter(m => r.ids.includes(m.practiceId)).length;
    else if (r.k === "read") n += r.ids.filter(id => s.reads[id]).length;
    else if (r.k === "exp") n += s.experiments.filter(e => r.only === "all" ? true : e.status === "concluido" && (r.only === "safety" ? e.safetyDropped : r.only === "tested" ? e.beliefAfter != null || !!e.happened : true)).length;
    else if (r.k === "safetyAct") n += s.completions.filter(c => c.safety).length;
    else if (r.k === "journal") n += s.journal.length;
    else if (r.k === "inv") n += s.inventory.length;
    else if (r.k === "thought") n += s.rpg?.thoughts?.length ?? 0;
  }
  return n;
}

export interface SkillView { skill: RpgSkill; tier: number; uses: number; lv: number; nextUses: number | null; canBuy: boolean; buyLabel: string | null }

/** Situação de cada habilidade: nível pelo uso, limitado pelos pontos investidos. */
export function skillTree(s: UseState, learned: Record<string, number>, pointsFree: number): SkillView[] {
  return SKILLS.map(skill => {
    const tier = learned[skill.id] ?? 0;
    const uses = skillUses(s, skill);
    let byUses = 1; while (byUses < 5 && uses >= SKILL_USES[byUses]) byUses++;
    const lv = tier === 0 ? 0 : Math.min(TIER_MAX[tier], byUses);
    const nextUses = tier === 0 ? null : lv < 5 ? SKILL_USES[lv] : null;
    const nextTier = tier + 1;
    const buyable = nextTier <= 3 && uses >= TIER_NEEDS[nextTier];
    return {
      skill, tier, uses, lv, nextUses,
      canBuy: buyable && pointsFree > 0,
      buyLabel: nextTier > 3 ? null : nextTier === 1 ? "Desbloquear" : nextTier === 2 ? "Aprofundar (nível 3)" : "Aprofundar (nível 5)"
    };
  });
}

export const pointsSpent = (learned: Record<string, number>) => Object.values(learned).reduce((a, b) => a + b, 0);

/* ---------- Kit de bolso ---------- */
/** As técnicas agrupadas pelo momento em que ajudam, não pela área. Sem pontos nem cadeados: todas
    ficam abertas desde o início, e o "quando usar" de cada uma é o que importa. */
export const KIT_MOMENTS: { id: string; title: string; hint: string; skills: string[] }[] = [
  { id: "antes", title: "Antes de uma situação", hint: "Quando algo ainda vai acontecer e a cabeça já está lá.", skills: ["dicotomia", "premeditatio", "previsao", "experimento", "imperfeicao", "inventario"] },
  { id: "ansiedade", title: "Na hora: a ansiedade subiu", hint: "Para voltar ao presente sem precisar fugir.", skills: ["ancora", "varredura", "onda", "rotular"] },
  { id: "lugar", title: "Na hora: num lugar com gente", hint: "Para tirar a atenção de você e pôr no mundo.", skills: ["cronista", "foco", "escudo"] },
  { id: "conversa", title: "Na hora: numa conversa", hint: "Para sair do roteiro na cabeça e entrar na conversa.", skills: ["escuta", "pergunta", "revelacao", "assunto", "semensaio"] },
  { id: "depois", title: "Depois", hint: "Para fechar o momento sem replay e sem tribunal.", skills: ["cima", "compaixao", "noite"] }
];
