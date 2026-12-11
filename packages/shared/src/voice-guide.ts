/* Voz guiada do mindfulness: qual voz do aparelho usar e o que ela fala.
   Tudo aqui é puro (sem navegador) para poder ser testado. A fala em si fica em apps/web/src/lib/voice.ts.

   Qualidade das vozes pt-BR segundo a lista aberta do Readium (github.com/readium/speech, json/pt.json):
   - muito alta: Microsoft Francisca/Thalita/Antonio "Online (Natural)" (Edge, precisa de internet)
   - alta: "Google português do Brasil" (Chrome no computador) e "Google português do Brasil N (Natural)" (Android)
   - média: Luciana, Fernanda, Felipe (Apple; melhores na versão "Melhorada"/"Premium" baixada nos Ajustes),
     Microsoft Maria/Daniel (Windows)
   - evitar: vozes "novidade" da Apple (Eddy, Flo, Grandma, Rocko…) e eSpeak, que soam robóticas. */

export interface VoiceInfo { name: string; lang: string; localService?: boolean }

const AVOID = /\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|fred|junior|kathy|ralph|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox)\b|espeak/i;

const norm = (lang: string) => lang.replace("_", "-").toLowerCase();

/** Nota de 0 a 100 para quão humana a voz soa numa prática calma. Negativa = só usar se não houver outra. */
export function voiceScore(v: VoiceInfo): number {
  const lang = norm(v.lang), n = v.name.toLowerCase();
  if (!lang.startsWith("pt")) return -1000;
  let s = lang === "pt-br" ? 0 : -40; // português de Portugal só como último recurso
  if (AVOID.test(n)) return s - 200;
  if (/online.*natural|natural.*online|multilingual/.test(n)) s += 100; // Edge, neural
  else if (/google.*natural/.test(n)) s += 85; // Android / ChromeOS, neural
  else if (/premium/.test(n)) s += 80; // Apple premium
  else if (/google/.test(n)) s += 70; // Chrome no computador
  else if (/enhanced|melhorad|aprimorad|neural|natural/.test(n)) s += 65; // Apple "Melhorada"
  else if (/luciana|fernanda|felipe|francisca|thalita|antonio/.test(n)) s += 40;
  else if (/maria|daniel/.test(n)) s += 30; // Windows, mais robóticas
  else s += 20;
  // Voz feminina e suave combina melhor com prática guiada (desempate, não regra).
  if (/francisca|thalita|luciana|fernanda|maria|afs|\b1\b/.test(n)) s += 3;
  return s;
}

/** Vozes em português do melhor para o pior. */
export function rankVoices<T extends VoiceInfo>(voices: T[]): T[] {
  return voices
    .map((v, i) => ({ v, i, s: voiceScore(v) }))
    .filter(x => x.s > -1000)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map(x => x.v);
}

/** Vozes online (neurais da Microsoft/Google) precisam de internet; as do aparelho funcionam offline. */
export const isNaturalVoice = (v: VoiceInfo) => voiceScore(v) >= 60;

/* ---------- O que a voz fala ----------
   Na tela as instruções são curtas (para ler rápido). Falado, o mesmo texto soa seco e apressado.
   Por isso cada instrução conhecida tem uma versão para ouvir: frases curtas, tom de convite,
   e cada frase vira um trecho separado com uma pausa de respiração entre elas.
   Se a instrução foi editada no admin e não está aqui, a voz lê o texto da tela, frase por frase. */

const SPOKEN: Record<string, string[]> = {
  // m1 Atenção à respiração
  "Sente-se ou fique de pé de forma confortável.": ["Encontre uma posição confortável.", "Pode ser sentando, ou de pé.", "Deixe os ombros descerem um pouquinho."],
  "Perceba o ar entrando e saindo, sem mudar o ritmo.": ["Agora, perceba o ar entrando…", "e saindo.", "Não precisa mudar nada. Só acompanhe."],
  "Escolha um ponto: narinas, peito ou barriga.": ["Escolha um lugar para descansar a atenção.", "Pode ser a ponta do nariz, o peito, ou a barriga.", "Fique com ele."],
  "A mente vai se distrair. Isso faz parte. Note para onde ela foi.": ["Em algum momento, a mente vai se distrair.", "Isso é normal. Faz parte.", "Quando perceber, só note para onde ela foi."],
  "Volte gentilmente para a próxima respiração.": ["E então, com gentileza, volte para a próxima respiração."],
  "Não há respiração certa. Só esta, agora.": ["Não existe respiração certa.", "Existe só esta…", "agora."],
  "Antes de terminar, amplie a atenção para o corpo inteiro.": ["Estamos chegando ao fim.", "Aos poucos, abra a atenção para o corpo inteiro."],
  // m2 Consciência corporal
  "Comece pelos pés. Note contato, temperatura, peso.": ["Vamos começar pelos pés.", "Perceba onde eles tocam o chão.", "A temperatura… o peso."],
  "Suba para as pernas e o quadril.": ["Agora, deixe a atenção subir devagar, pelas pernas…", "até o quadril."],
  "Repare na barriga e no peito se movendo.": ["Repare na barriga e no peito,", "subindo e descendo com a respiração."],
  "Ombros, braços e mãos. Tensão também é uma sensação.": ["Agora os ombros, os braços, as mãos.", "Se houver tensão, tudo bem.", "Tensão também é só uma sensação."],
  "Pescoço, rosto, mandíbula. Só observe.": ["Leve a atenção ao pescoço…", "ao rosto…", "à mandíbula.", "Só observe, sem precisar mudar."],
  "Se encontrar desconforto, deixe-o estar ali por um instante.": ["Se encontrar algum desconforto, você pode deixar que ele fique ali, por um instante."],
  "Sinta o corpo inteiro, de uma vez, como um todo.": ["Para terminar, sinta o corpo inteiro de uma vez.", "Inteiro. Aqui."],
  // m3 Sons ao redor
  "Feche os olhos ou deixe o olhar baixo.": ["Se quiser, feche os olhos.", "Ou só deixe o olhar descansar, baixo."],
  "Perceba o som mais alto do ambiente.": ["Perceba qual é o som mais alto ao seu redor."],
  "Agora procure um som mais distante.": ["Agora, procure um som mais distante.", "Lá longe."],
  "Repare nos sons mais sutis, perto de você.": ["E agora os sons mais baixinhos, bem perto de você."],
  "Deixe os sons chegarem e irem, sem nomear tudo.": ["Deixe os sons chegarem…", "e irem embora.", "Não precisa dar nome a cada um."],
  "Quando a mente fizer comentários, volte para o som.": ["Se a mente começar a comentar, tudo bem.", "Só volte para o som."],
  "Ouça o conjunto, como uma paisagem sonora.": ["Para terminar, ouça tudo junto,", "como uma paisagem feita de sons."],
  // m4 Observar pensamentos
  "Ancore-se em algumas respirações.": ["Comece com algumas respirações tranquilas.", "Só sinta o ar."],
  "Imagine que pensamentos são carros passando numa rua.": ["Agora imagine que você está na calçada,", "e que os pensamentos são carros passando na rua."],
  "Quando um pensamento surgir, apenas note: “um pensamento”.": ["Quando um pensamento aparecer, apenas note:", "um pensamento."],
  "Pensamentos sobre como você parece? Também são carros.": ["Pensamentos sobre como você está parecendo para os outros…", "também são só carros passando."],
  "Você não precisa entrar no carro nem empurrá-lo.": ["Você não precisa entrar no carro.", "E nem precisa empurrá-lo.", "Só deixe passar."],
  "Se perceber que embarcou em um, só desça e volte à calçada.": ["Se perceber que entrou em um deles, está tudo bem.", "Só desça, e volte para a calçada."],
  "Termine com três respirações calmas.": ["Para terminar, três respirações calmas.", "No seu ritmo."],
  // m5 Atenção aberta
  "Comece com a respiração por alguns instantes.": ["Comece só com a respiração, por alguns instantes."],
  "Agora abra a atenção: sons, corpo, luz, temperatura.": ["Agora, abra a atenção.", "Os sons… o corpo… a luz… a temperatura."],
  "Deixe o que for mais vivo aparecer.": ["Deixe aparecer o que estiver mais presente agora."],
  "Não segure nada. Só perceba o que surge e passa.": ["Não precisa segurar nada.", "Só perceba o que surge…", "e passa."],
  "Se a mente se fixar em algo, solte e abra de novo.": ["Se a mente se prender em alguma coisa, solte com calma,", "e abra de novo."],
  "Você é o espaço onde tudo isso acontece.": ["Você é como o espaço…", "onde tudo isso acontece."],
  "Volte devagar, notando o ambiente ao redor.": ["Aos poucos, vá voltando.", "Perceba o lugar ao seu redor."],
  // m6 Aceitação de sensações
  "Lembre de uma situação social levemente desconfortável.": ["Traga à mente uma situação social só um pouco desconfortável.", "Nada muito difícil."],
  "Repare onde isso aparece no corpo: peito, estômago, rosto.": ["Repare onde isso aparece no corpo.", "Talvez no peito, no estômago, ou no rosto."],
  "Dê um nome simples: aperto, calor, agitação.": ["Dê um nome simples para o que sente.", "Aperto… calor… agitação."],
  "Respire em direção a essa região, sem tentar desfazer nada.": ["Respire em direção a esse lugar,", "sem tentar desfazer nada."],
  "Diga mentalmente: “posso sentir isso e continuar”.": ["Diga para você mesmo, em pensamento:", "posso sentir isso…", "e continuar."],
  "A sensação pode mudar, ficar ou passar. Tudo bem.": ["A sensação pode mudar, pode ficar, ou pode passar.", "Tudo bem, de qualquer jeito."],
  "Volte para a respiração e para o ambiente.": ["Agora, volte para a respiração…", "e para o lugar onde você está."],
};

/** Divide um texto qualquer em frases, para a voz respirar entre elas. */
export function splitSentences(text: string): string[] {
  return text.split(/(?<=[.!?…:])\s+/).map(s => s.trim()).filter(Boolean);
}

/** O que a voz fala para uma instrução da prática. */
export function spokenCue(cue: string): string[] {
  return SPOKEN[cue.trim()] ?? splitSentences(cue);
}

/** Falas de abertura, pausa, volta e fim, no mesmo tom. */
export const VOICE_LINES = {
  intro: (name: string) => [`Vamos começar. ${name}.`, "Se quiser, feche os olhos.", "Eu vou te acompanhando, passo a passo, e aviso quando terminar."],
  paused: ["Tudo bem. Vamos fazer uma pausa.", "Volte quando quiser."],
  resume: ["Vamos continuar."],
  on: ["Voz ligada. Estou aqui com você."],
  end: ["Nossa prática terminou.", "Antes de abrir os olhos, perceba como você está agora.", "Quando quiser, abra os olhos devagar."],
  sample: ["Olá. Esta é a voz que vai te acompanhar.", "Respire com calma."],
};

/** Pausa (ms) depois de uma frase: maior no fim de frase e depois de reticências, menor depois de vírgula. */
export function pauseAfter(sentence: string): number {
  const t = sentence.trim();
  if (/…$|\.\.\.$/.test(t)) return 1400;
  if (/[.!?]$/.test(t)) return 1100;
  if (/[,:;]$/.test(t)) return 500;
  return 800;
}
