/* DESENVOLVA — quatro áreas novas de prática (spec docs/specs/novas-areas.md).
   G Comunicação · H Corpo e sono · I Autocompaixão · J Valores e propósito.
   Mesmo cuidado de seed-more: texto original e genérico, sem promessa clínica nem conselho médico,
   sem contato visual nem exposição forçada. Toda tarefa aceita uma versão menor.
   Vão para content_items pelo seed (ids novos entram em produção no próximo deploy). */
import type { Activity, FocusAreaId, ModuleId } from "./types";

type Base = Omit<Activity, "desc" | "goal" | "steps">;
const T = (b: Base, desc: string, goal: string, steps: string[]): Activity => ({ ...b, desc, goal, steps });

/** Módulos das áreas novas, com o nome mostrado no app. */
export const NEW_MODULES: Record<Extract<ModuleId, "G" | "H" | "I" | "J">, string> = { G: "Comunicação", H: "Corpo e sono", I: "Autocompaixão", J: "Valores e propósito" };

/** Área de cada módulo novo (a mesma usada no rodízio e em "Áreas em destaque"). */
export const MODULE_AREA: Partial<Record<ModuleId, FocusAreaId>> = { G: "comunica", H: "corpo", I: "autocomp", J: "valores" };

export const AREA_ACTIVITIES: Activity[] = [
  // G — Comunicação: começar conversas, dizer não, pedir ajuda
  T({ id: "g1", module: "G", name: "Pedir ajuda com algo pequeno", skills: ["coragem", "confianca"], type: "pratica", period: "diaria", diff: 1, dur: 5, ctx: "trabalho" },
    "Pedir uma ajuda simples a alguém, em vez de resolver tudo sozinho para não incomodar.",
    "Perceber que pedir ajuda é uma troca comum entre pessoas, não um peso.",
    ["Escolha algo pequeno: uma dúvida, um favor rápido, uma opinião.", "Peça de forma curta: “você pode me ajudar com uma coisa rápida?”.", "Se a resposta for não, tudo bem: o passo era pedir.", "Depois, note o que aconteceu de verdade."]),
  T({ id: "g2", module: "G", name: "Um não gentil", skills: ["autonomia", "confianca"], type: "pratica", period: "diaria", diff: 2, dur: 5, ctx: "familia" },
    "Recusar um pedido pequeno que você não quer ou não pode atender, com gentileza e sem longas desculpas.",
    "Treinar que dá para dizer não e continuar em boa relação.",
    ["Escolha um pedido de baixo risco: um convite, um favor, uma tarefa extra.", "Use uma frase curta: “dessa vez não vou conseguir, obrigado por lembrar de mim”.", "Evite explicar demais. Uma frase basta.", "Se for difícil agora, escreva a frase e use na próxima oportunidade."]),
  T({ id: "g3", module: "G", name: "Abrir com uma frase simples", skills: ["coragem", "confianca"], type: "pratica", period: "diaria", diff: 1, dur: 5, ctx: "social" },
    "Começar uma conversa curta com alguém conhecido usando uma frase bem simples.",
    "Mostrar para si que o começo de uma conversa não precisa ser brilhante.",
    ["Escolha alguém com quem você já tem algum contato.", "Use uma abertura simples: “e aí, como foi seu dia?” ou um comentário sobre o momento.", "Ouça a resposta com curiosidade, sem planejar a próxima frase.", "A conversa pode durar só um minuto. Conta igual."]),
  T({ id: "g4", module: "G", name: "A mensagem que estava adiando", skills: ["coragem", "autonomia"], type: "pratica", period: "diaria", diff: 1, dur: 5, ctx: "online" },
    "Enviar uma mensagem que você vinha deixando para depois por receio de como seria recebida.",
    "Diminuir o peso da espera fazendo o passo pequeno.",
    ["Escolha uma mensagem de baixo risco: responder alguém, retomar um contato, confirmar algo.", "Escreva em poucas linhas, sem revisar muitas vezes.", "Envie e deixe o celular de lado por alguns minutos.", "Se não for hoje, escreva o rascunho. Já é um passo."]),
  T({ id: "g5", module: "G", name: "Dizer do que você precisa", skills: ["autonomia", "confianca"], type: "pratica", period: "diaria", diff: 2, dur: 5, ctx: "familia" },
    "Falar uma necessidade sua de forma direta e gentil, começando com “eu preciso” ou “eu gostaria”.",
    "Treinar que suas necessidades também podem ser ditas em voz alta.",
    ["Escolha algo pequeno: silêncio por um tempo, ajuda numa tarefa, mudar um horário.", "Diga: “eu gostaria de…” ou “eu preciso de…”.", "Não precisa justificar muito.", "Repare na resposta e no que você sentiu depois."]),
  T({ id: "g6", module: "G", name: "Pedir para repetir", skills: ["coragem", "atencao"], type: "pratica", period: "diaria", diff: 1, dur: 2, ctx: "comercio", safety: true },
    "Quando não entender algo, pedir que a pessoa repita, em vez de fingir que entendeu.",
    "Largar um disfarce comum e ver que pedir para repetir é normal.",
    ["Na próxima vez que não ouvir ou não entender, diga: “desculpa, pode repetir?”.", "Ouça com atenção a segunda vez.", "Note se a pessoa reagiu como você imaginava."]),
  T({ id: "g7", module: "G", name: "Discordar com calma", skills: ["autonomia", "coragem"], type: "pratica", period: "semanal", diff: 3, dur: 10, ctx: "trabalho" },
    "Dizer que você vê algo de outro jeito, numa conversa de baixo risco, com respeito.",
    "Mostrar para si que discordar não é brigar e que sua opinião pode existir junto com a do outro.",
    ["Escolha um assunto leve: um filme, um plano, um detalhe de trabalho.", "Comece reconhecendo o outro: “entendo o seu ponto…”.", "Diga o seu: “eu vejo um pouco diferente, porque…”.", "Não precisa convencer ninguém. O passo é falar."]),

  // H — Corpo e sono: respiração, relaxamento, rotina
  T({ id: "h1", module: "H", name: "Respiração com saída longa", skills: ["mindful"], type: "pratica", period: "diaria", diff: 1, dur: 3, ctx: "casa" },
    "Respirar algumas vezes deixando a saída do ar um pouco mais longa que a entrada.",
    "Ter um jeito simples de desacelerar o corpo quando a tensão sobe.",
    ["Sente ou fique de pé de um jeito confortável.", "Puxe o ar pelo nariz contando até quatro.", "Solte devagar contando até seis, sem forçar.", "Repita por um ou dois minutos. Se ficar desconfortável, volte a respirar normalmente."]),
  T({ id: "h2", module: "H", name: "Soltar os ombros", skills: ["mindful"], type: "pratica", period: "diaria", diff: 1, dur: 3, ctx: "casa" },
    "Notar onde o corpo está segurando tensão, como ombros, mandíbula e mãos, e soltar um pouco.",
    "Perceber a tensão cedo, antes que ela tome conta.",
    ["Pare por um momento onde estiver.", "Repare nos ombros: estão subidos? Deixe-os descer.", "Solte a mandíbula e abra as mãos.", "Respire uma vez devagar e siga o que estava fazendo."]),
  T({ id: "h3", module: "H", name: "Relaxar por partes", skills: ["mindful"], type: "pratica", period: "diaria", diff: 1, dur: 10, ctx: "casa" },
    "Contrair de leve e depois soltar grupos de músculos, um de cada vez.",
    "Aprender a diferença entre tenso e solto no próprio corpo.",
    ["Deite ou sente num lugar tranquilo.", "Comece pelas mãos: feche de leve por cinco segundos e solte.", "Siga para braços, ombros, rosto, barriga, pernas e pés.", "Sem forçar. Se alguma parte doer, pule essa parte."]),
  T({ id: "h4", module: "H", name: "Desligar a tela antes de deitar", skills: ["autonomia", "mindful"], type: "pratica", period: "diaria", diff: 2, dur: 30, ctx: "casa" },
    "Deixar o celular de lado um tempo antes de dormir e fazer algo calmo no lugar.",
    "Criar um intervalo entre o dia e o sono, sem rolar a tela até tarde.",
    ["Escolha um horário para largar a tela, mesmo que seja só 15 minutos antes.", "Deixe o celular longe da cama, se der.", "Faça algo calmo: ler, alongar, tomar um banho.", "Se não deu hoje, tudo bem. Tente de novo amanhã."]),
  T({ id: "h5", module: "H", name: "Luz e movimento pela manhã", skills: ["mindful", "autonomia"], type: "pratica", period: "diaria", diff: 1, dur: 10, ctx: "rua" },
    "Pegar um pouco de luz do dia e mexer o corpo de leve logo cedo.",
    "Começar o dia prestando atenção no corpo e no ambiente, e não só nos pensamentos.",
    ["Abra a janela ou saia por alguns minutos.", "Caminhe ou alongue de leve, no seu ritmo.", "Repare em três coisas: a luz, a temperatura, um som.", "Faça só o que for confortável para o seu corpo."]),
  T({ id: "h6", module: "H", name: "Respirar antes de entrar", skills: ["mindful", "coragem"], type: "pratica", period: "diaria", diff: 1, dur: 2, ctx: "social" },
    "Antes de entrar num lugar com gente, fazer três respirações lentas.",
    "Ter um ritual curto para chegar mais presente, não para fazer a ansiedade sumir.",
    ["Na porta ou no caminho, pare por um instante.", "Faça três respirações com a saída mais longa.", "Sinta os pés no chão.", "Entre e leve a atenção para o lugar, não para você."]),
  T({ id: "h7", module: "H", name: "Um horário para acordar", skills: ["autonomia"], type: "reflexao", period: "semanal", diff: 2, dur: 5, ctx: "casa" },
    "Escolher um horário parecido para acordar nos próximos dias, inclusive no fim de semana.",
    "Dar ao corpo uma rotina mais previsível, com flexibilidade.",
    ["Escolha um horário realista para acordar esta semana.", "Coloque o despertador e anote o horário.", "No fim da semana, veja como foi, sem cobrança.", "Se o sono te preocupa há algum tempo, vale conversar com um profissional de saúde."]),

  // I — Autocompaixão: lidar com a autocrítica
  T({ id: "i1", module: "I", name: "Dar nome ao crítico interno", skills: ["estima", "mindful"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa" },
    "Dar um apelido para a voz que te critica, para reconhecer quando ela aparece.",
    "Criar um pouco de distância entre você e a autocrítica.",
    ["Pense na frase crítica que mais aparece na sua cabeça.", "Dê um apelido para essa voz, de preferência um pouco engraçado.", "Quando ela aparecer, diga por dentro: “lá vem o ___”.", "Não precisa discutir com ela. Só reconhecer."]),
  T({ id: "i2", module: "I", name: "O que eu diria a um amigo", skills: ["estima"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa" },
    "Pegar uma crítica que você fez a si hoje e responder como responderia a um amigo.",
    "Usar com você o mesmo tom que usa com quem você gosta.",
    ["Lembre de algo que você se criticou hoje.", "Imagine um amigo contando a mesma coisa sobre ele.", "Escreva o que você diria a esse amigo.", "Leia a frase de novo, agora para você."]),
  T({ id: "i3", module: "I", name: "Mão no peito", skills: ["estima", "mindful"], type: "pratica", period: "diaria", diff: 1, dur: 2, ctx: "casa" },
    "Um gesto simples de apoio com uma frase gentil, num momento difícil.",
    "Ter um jeito rápido de se acolher em vez de se cobrar.",
    ["Coloque a mão no peito ou em outro lugar que seja confortável.", "Respire devagar uma vez.", "Diga por dentro: “isso está difícil, e tudo bem sentir isso”.", "Fique alguns segundos antes de voltar ao que estava fazendo."]),
  T({ id: "i4", module: "I", name: "Uma frase de apoio depois de um erro", skills: ["estima", "confianca"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa" },
    "Escrever uma frase de apoio sobre um erro pequeno do dia.",
    "Lembrar que errar faz parte de tentar.",
    ["Escolha um erro pequeno de hoje ou de ontem.", "Escreva o que aconteceu em uma linha, só os fatos.", "Escreva uma frase de apoio: “foi chato, e eu continuo valendo o mesmo”.", "Se quiser, anote o que você tentaria diferente, sem tribunal."]),
  T({ id: "i5", module: "I", name: "Trocar o “eu deveria”", skills: ["estima", "autonomia"], type: "reflexao", period: "diaria", diff: 2, dur: 5, ctx: "casa" },
    "Reescrever cobranças do tipo “eu deveria” em frases mais gentis.",
    "Trocar a cobrança por escolha.",
    ["Anote dois ou três “eu deveria…” que passaram pela sua cabeça.", "Reescreva cada um como “eu gostaria de…” ou “eu posso tentar…”.", "Veja qual versão te dá mais vontade de agir.", "Guarde a frase nova para usar quando a cobrança voltar."]),
  T({ id: "i6", module: "I", name: "Não é só comigo", skills: ["estima", "confianca"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa" },
    "Lembrar que muitas pessoas sentem vergonha, nervosismo e insegurança em situações sociais.",
    "Trocar o “só eu sou assim” por “isso é humano”.",
    ["Pense numa situação recente em que você se sentiu inadequado.", "Pense em quantas pessoas, agora mesmo, estão sentindo algo parecido.", "Escreva: “isso faz parte de ser gente”.", "Repare se o peso mudou um pouco."]),
  T({ id: "i7", module: "I", name: "Pausa depois de um momento constrangedor", skills: ["estima", "mindful"], type: "pratica", period: "semanal", diff: 2, dur: 10, ctx: "social" },
    "Depois de um momento sem graça, cuidar de você em vez de repassar a cena muitas vezes.",
    "Interromper o replay com gentileza.",
    ["Quando perceber que está repassando a cena, pare e respire uma vez.", "Diga para si: “foi desconfortável, já passou”.", "Faça algo concreto e gentil: beber água, sair um pouco, mandar mensagem para alguém querido.", "Se o replay voltar, tudo bem. Volte para o que está fazendo."]),

  // J — Valores e propósito: o que importa de verdade
  T({ id: "j1", module: "J", name: "Três coisas que importam", skills: ["autonomia", "estima"], type: "reflexao", period: "semanal", diff: 1, dur: 10, ctx: "casa" },
    "Escolher três valores que importam para você, como curiosidade, cuidado ou honestidade.",
    "Ter uma bússola que não depende do que os outros vão pensar.",
    ["Pense em momentos em que você se sentiu bem consigo.", "O que você estava valorizando ali? Escreva palavras soltas.", "Escolha as três que mais têm a ver com você.", "Não existe resposta certa. Pode mudar com o tempo."]),
  T({ id: "j2", module: "J", name: "Um passo pequeno por um valor", skills: ["autonomia", "coragem"], type: "pratica", period: "diaria", diff: 1, dur: 10, ctx: "casa" },
    "Fazer hoje uma ação pequena que combine com algo que importa para você.",
    "Agir pelo que importa, mesmo com um pouco de desconforto junto.",
    ["Escolha um valor seu: aprender, cuidar, criar, estar perto de alguém.", "Pense numa ação de até dez minutos que combine com ele.", "Faça do jeito que der.", "Repare como foi fazer algo pelo que importa."]),
  T({ id: "j3", module: "J", name: "O medo ou o valor?", skills: ["autonomia", "coragem"], type: "reflexao", period: "diaria", diff: 2, dur: 5, ctx: "social" },
    "Antes de evitar algo, perguntar o que você escolheria se o medo não decidisse sozinho.",
    "Perceber quando o medo está escolhendo por você.",
    ["Quando sentir vontade de desistir de algo, pare um instante.", "Pergunte: “o que eu faria se o medo não mandasse aqui?”.", "Escolha uma versão pequena disso, se fizer sentido.", "Escolher não fazer também vale. O importante é escolher de olhos abertos."]),
  T({ id: "j4", module: "J", name: "Por que isso importa para mim", skills: ["autonomia"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa" },
    "Pegar uma situação que te deixa ansioso e escrever o que de importante existe por trás dela.",
    "Lembrar que a ansiedade muitas vezes aparece perto do que importa.",
    ["Escolha uma situação que te dá frio na barriga.", "Pergunte: “por que isso importa para mim?”.", "Escreva uma frase sobre o valor por trás: amizade, trabalho bem feito, liberdade.", "Leia a frase antes da próxima vez que essa situação vier."]),
  T({ id: "j5", module: "J", name: "Revisão do dia pelos valores", skills: ["estima", "autonomia"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa" },
    "No fim do dia, lembrar de um momento em que você agiu de acordo com algo que importa.",
    "Notar os passos que já existem, mesmo pequenos.",
    ["Antes de dormir, pense no seu dia.", "Encontre um momento em que você agiu de acordo com um valor seu.", "Escreva uma linha sobre ele.", "Se não encontrar, escolha um para amanhã."]),
  T({ id: "j6", module: "J", name: "Alguém que você admira", skills: ["estima"], type: "reflexao", period: "semanal", diff: 1, dur: 10, ctx: "casa" },
    "Pensar em alguém que você admira e no que, exatamente, você admira nessa pessoa.",
    "Descobrir valores seus a partir do que te inspira.",
    ["Pense numa pessoa real ou personagem que você admira.", "Escreva três qualidades dela.", "Para cada uma, pense: “onde isso já aparece em mim, mesmo pouco?”.", "Escolha uma para praticar esta semana."]),
  T({ id: "j7", module: "J", name: "Um gesto de cuidado", skills: ["coragem", "estima"], type: "pratica", period: "diaria", diff: 2, dur: 10, ctx: "familia" },
    "Fazer algo pequeno por alguém, do seu jeito, sem esperar retorno.",
    "Viver um valor de cuidado na prática e tirar o foco de como você está parecendo.",
    ["Escolha alguém próximo.", "Pense num gesto simples: uma mensagem, uma ajuda, um elogio sincero.", "Faça sem planejar demais.", "Repare como foi para você."])
];

/** Técnica do Kit de bolso que cada tarefa das áreas novas treina (conta como uso da técnica). */
export const AREA_ACTIVITY_SKILL: Record<string, string> = {
  g1: "semensaio", g2: "premeditatio", g3: "assunto", g4: "semensaio", g5: "revelacao", g6: "escudo", g7: "premeditatio",
  h1: "ancora", h2: "varredura", h3: "varredura", h4: "noite", h5: "varredura", h6: "ancora", h7: "noite",
  i1: "rotular", i2: "compaixao", i3: "compaixao", i4: "compaixao", i5: "rotular", i6: "compaixao", i7: "cima",
  j1: "inventario", j2: "dicotomia", j3: "premeditatio", j4: "cima", j5: "noite", j6: "inventario", j7: "revelacao"
};
