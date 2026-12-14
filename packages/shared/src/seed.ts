/* DESENVOLVA — conteúdo inicial (seed).
   Texto original. Atividades, práticas, lições, estoicismo, livros, reflexões e
   sugestões vão para o banco (tabela content_items) pelo seed e podem ser editados
   na área de administração. Atributos, níveis, regiões, tipos de XP e conquistas
   ficam aqui porque as regras do jogo dependem deles. */
import { MORE_ACTIVITIES } from "./seed-more";
import { AREA_ACTIVITIES } from "./seed-areas";
import type { Achievement, Activity, CatalogBook, InventoryCat, Lesson, Level, Practice, Region, Skill, Stoic, XpType } from "./types";

export const SEED = (() => {
  const SKILLS: Skill[] = [
    { id: "atencao", name: "Atenção externa", short: "Atenção", color: "#7aa2f7", icon: "eye",
      desc: "Deixar de monitorar a própria imagem e voltar a participar do ambiente e da atividade." },
    { id: "mindful", name: "Mindfulness", short: "Mindfulness", color: "#a08ce6", icon: "wave",
      desc: "Perceber pensamentos, emoções e sensações sem lutar contra eles nem segui-los no automático." },
    { id: "estima", name: "Autoestima", short: "Autoestima", color: "#e0a3b8", icon: "leaf",
      desc: "Valorizar-se de um jeito menos dependente de aprovação, comparação, aparência ou produtividade." },
    { id: "confianca", name: "Autoconfiança", short: "Confiança", color: "#d9b56a", icon: "step",
      desc: "Agir mesmo com incerteza, desconforto ou insegurança, sem esperar se sentir pronto." },
    { id: "coragem", name: "Coragem e espontaneidade", short: "Coragem", color: "#f0a36b", icon: "spark",
      desc: "Conversar, dançar e participar sem tentar controlar a impressão que se causa." },
    { id: "autonomia", name: "Autonomia emocional", short: "Autonomia", color: "#6cc4b0", icon: "compass",
      desc: "Distinguir o que está sob seu controle do que não está, e escolher como agir." }
  ];

  /* Tipos de XP (valores padrão, editáveis no Perfil) */
  const XP_TYPES: Record<XpType, { label: string; xp: number }> = {
    mindfulness: { label: "Prática de mindfulness", xp: 20 },
    reflexao: { label: "Reflexão", xp: 15 },
    leitura: { label: "Leitura", xp: 15 },
    experimento: { label: "Experimento comportamental", xp: 40 },
    seguranca: { label: "Redução intencional de comportamento de segurança", xp: 30 },
    aprendizado: { label: "Registro de aprendizado", xp: 20 },
    pratica: { label: "Prática no mundo real (missão ou desafio)", xp: 25 }
  };

  const LEVELS: Level[] = [
    { n: 1, name: "Observador", xp: 0, color: "#8b95b8",
      desc: "Você começa notando. Perceber os próprios padrões, sem julgá-los, já é participar da jornada.", conds: [] },
    { n: 2, name: "Explorador", xp: 150, color: "#7aa2f7",
      desc: "A curiosidade fica maior que a cautela. Você testa pequenas coisas para ver o que acontece.",
      conds: [{ k: "learnings", min: 1, label: "Registrar 1 aprendizado" }] },
    { n: 3, name: "Praticante", xp: 400, color: "#a08ce6",
      desc: "A prática vira parte da rotina. Você sabe que não precisa se sentir bem para agir.",
      conds: [{ k: "experiments", min: 1, label: "Concluir 1 experimento" }, { k: "mindfulness", min: 3, label: "Fazer 3 práticas de mindfulness" }] },
    { n: 4, name: "Desbravador", xp: 800, color: "#6cc4b0",
      desc: "Você vai a lugares que antes evitava, e leva o desconforto junto quando ele aparece.",
      conds: [{ k: "experiments", min: 3, label: "Concluir 3 experimentos" }, { k: "areas", min: 4, label: "Praticar 4 atributos diferentes" }] },
    { n: 5, name: "Autônomo", xp: 1400, color: "#d9b56a",
      desc: "Suas escolhas seguem seus valores mais do que o olhar dos outros.",
      conds: [{ k: "experiments", min: 6, label: "Concluir 6 experimentos" }, { k: "inventory", min: 5, label: "Ter 5 itens no Inventário de Valor" }, { k: "reads", min: 4, label: "Estudar 4 conteúdos" }] },
    { n: 6, name: "Livre para viver", xp: 2200, color: "#f3d48b",
      desc: "Ansiedade pode aparecer, pessoas podem olhar, e mesmo assim você participa da vida.",
      conds: [{ k: "experiments", min: 10, label: "Concluir 10 experimentos" }, { k: "areas", min: 6, label: "Praticar os 6 atributos" }, { k: "learnings", min: 15, label: "Registrar 15 aprendizados" }] }
  ];

  const REGIONS: Region[] = [
    { id: "floresta", name: "Floresta da Consciência", skill: "mindful",
      desc: "Entre árvores silenciosas você aprende a notar o que acontece por dentro sem precisar consertar nada.",
      explore: "Práticas de mindfulness e observação de pensamentos.", unlock: "Aberta desde o início." },
    { id: "vale", name: "Vale da Atenção", skill: "atencao",
      desc: "Um vale aberto, cheio de sons e cores. Aqui a atenção sai do espelho e volta para o mundo.",
      explore: "Caminhadas atentas, conversas com foco no assunto, conteúdos sobre o efeito holofote.", unlock: "Abre com sua primeira atividade de atenção externa." },
    { id: "montanhas", name: "Montanhas da Coragem", skill: "coragem",
      desc: "Trilhas de várias inclinações. Você escolhe a subida, e cada passo conta, mesmo com o coração acelerado.",
      explore: "Experimentos comportamentais e desafios de espontaneidade.", unlock: "Abre com seu primeiro experimento ou desafio." },
    { id: "jardim", name: "Jardim da Autovalorização", skill: "estima",
      desc: "Um jardim que cresce com cuidado, não com cobrança. Aqui você reconhece o que já tem valor.",
      explore: "Inventário de Valor, diário de autoestima e reflexões.", unlock: "Abre com seu primeiro registro de autoestima." },
    { id: "templo", name: "Templo da Sabedoria", skill: "autonomia",
      desc: "Colunas antigas e ideias vivas. Epicteto, Marco Aurélio e Sêneca como companheiros de estrada.",
      explore: "Biblioteca de filosofia prática e reflexões sobre controle e valores.", unlock: "Abre quando você estuda seu primeiro conteúdo estoico." },
    { id: "horizonte", name: "Horizonte da Liberdade", skill: "confianca",
      desc: "Não é um lugar de chegada. É a vista que aparece quando você já viveu um pouco de cada região.",
      explore: "Desafios livres que misturam tudo o que você praticou.", unlock: "Abre com as cinco regiões exploradas e o nível Praticante." }
  ];

  const CONTEXTS: Record<string, string> = { rua: "Rua e passeios", comercio: "Lojas e serviços", trabalho: "Trabalho e estudo", social: "Amigos e grupos", show: "Shows e festas", casa: "Em casa", online: "Online e mensagens", familia: "Família" };

  /* Atividades: missões e desafios. period: diaria | semanal. diff: 1 leve, 2 moderada, 3 intensa */
  const ACTIVITIES: Activity[] = [
    // Módulo A — Atenção externa
    { id: "a1", module: "A", name: "Caminhada no ambiente", skills: ["atencao", "mindful"], type: "pratica", period: "diaria", diff: 1, dur: 15, ctx: "rua", safety: true,
      desc: "Uma caminhada em local público com a atenção na atividade e no lugar.",
      goal: "Treinar a atenção para fora: participar do ambiente, não fiscalizá-lo.",
      steps: ["Escolha um trajeto curto, como uma rua, um parque ou um corredor de shopping.", "Repare no chão sob os pés, no ritmo do passo, nas cores e nos sons.", "Quando notar que a atenção voltou para você (postura, rosto, olhar), registre “voltei para mim” e devolva a atenção ao caminho.", "Não precisa procurar pessoas nem evitá-las. Elas fazem parte do cenário, como as árvores."] },
    { id: "a2", module: "A", name: "Compras sem ajustar a postura", skills: ["atencao", "confianca"], type: "pratica", period: "semanal", diff: 2, dur: 20, ctx: "comercio", safety: true,
      desc: "Fazer compras com a atenção nos produtos, não no próprio corpo.",
      goal: "Reduzir o hábito de corrigir postura e expressão para parecer natural.",
      steps: ["Vá a um mercado ou loja com uma lista curta.", "Leia rótulos, compare preços, sinta o peso dos itens.", "Se perceber que está ajustando a postura ou o rosto, deixe como está e volte para a lista.", "Ao sair, anote uma coisa que você notou na loja."] },
    { id: "a3", module: "A", name: "Conversa com foco no assunto", skills: ["atencao", "coragem"], type: "pratica", period: "diaria", diff: 2, dur: 10, ctx: "social", safety: true,
      desc: "Numa conversa qualquer, colocar a atenção no que está sendo dito.",
      goal: "Trocar o monitoramento de si pela curiosidade sobre o assunto.",
      steps: ["Em uma conversa do dia, escolha ficar curioso sobre o tema.", "Repare em palavras, detalhes e no que você gostaria de saber mais.", "Quando a mente for para “como estou parecendo?”, volte para a última frase que ouviu.", "Faça ao menos uma pergunta que nasceu do interesse genuíno."] },
    { id: "a4", module: "A", name: "Deixar o olhar acontecer", skills: ["atencao", "mindful"], type: "pratica", period: "diaria", diff: 2, dur: 10, ctx: "rua", safety: true,
      desc: "Permitir que os olhos se movam naturalmente, sem controlar para onde vão.",
      goal: "Soltar o controle do olhar. Não é buscar contato visual, é parar de vigiá-lo.",
      steps: ["Em um lugar com movimento, deixe os olhos irem para onde quiserem, como fariam com uma paisagem.", "Não force olhar para pessoas nem desvie de propósito.", "Se o olhar cruzar com o de alguém, apenas siga com o que estava fazendo.", "Ao terminar, anote o que de fato aconteceu (fatos), separado do que você imaginou."] },
    { id: "a5", module: "A", name: "Sem disfarce", skills: ["atencao", "coragem", "autonomia"], type: "pratica", period: "semanal", diff: 3, dur: 10, ctx: "rua", safety: true,
      desc: "Quando perceber que alguém notou seu olhar, não disfarçar.",
      goal: "Aceitar ser percebido sem precisar corrigir a impressão.",
      steps: ["Durante um passeio, siga normalmente.", "Se perceber que alguém notou que você olhou, não finja mexer no celular nem vire o rosto de repente.", "Continue o que estava fazendo, no seu ritmo.", "Repare: o momento passou? O que você observou de fato?"] },
    { id: "a6", module: "A", name: "Três detalhes do lugar", skills: ["atencao"], type: "pratica", period: "diaria", diff: 1, dur: 3, ctx: "rua",
      desc: "Uma mini-missão: notar três detalhes do ambiente onde você está.",
      goal: "Um exercício rápido de atenção externa, bom para dias corridos.",
      steps: ["Onde estiver, encontre um som, uma cor e uma textura.", "Fique alguns segundos com cada um.", "Pronto. Isso já é treinar a atenção para fora."] },
    // Módulo C — laboratório
    { id: "c1", module: "C", name: "Planejar um experimento", skills: ["confianca", "autonomia"], type: "reflexao", period: "semanal", diff: 1, dur: 10, ctx: "casa", lab: true,
      desc: "Escolher uma situação e montar um experimento pequeno no Laboratório.",
      goal: "Transformar um medo em uma pergunta testável.",
      steps: ["Abra o Laboratório e toque em Novo experimento.", "Escolha uma situação real da semana.", "Escreva o que você acha que vai acontecer e o teste mais leve que faria sentido.", "Você não precisa fazer hoje. Planejar já conta."] },
    // Módulo D — autoestima
    { id: "d1", module: "D", name: "Três itens de valor", skills: ["estima"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa", inventory: true,
      desc: "Adicionar três itens ao seu Inventário de Valor.",
      goal: "Lembrar de qualidades e atitudes que não dependem de aparência ou aprovação.",
      steps: ["Abra Treinar, aba Autoestima.", "Registre três itens, de qualquer categoria.", "Vale coisa pequena: “cuidei de alguém hoje” conta."] },
    { id: "d2", module: "D", name: "Carta de autocompaixão", skills: ["estima", "mindful"], type: "reflexao", period: "semanal", diff: 2, dur: 15, ctx: "casa",
      desc: "Escrever para si como escreveria para um amigo que passou pela mesma situação.",
      goal: "Trocar a autocrítica dura por um tom de cuidado e realismo.",
      steps: ["Lembre de um momento recente em que se cobrou demais.", "Imagine um amigo vivendo exatamente isso. O que você diria a ele?", "Escreva esse texto para você mesmo, no mesmo tom.", "Releia e repare como soa."] },
    { id: "d3", module: "D", name: "Pausa na comparação", skills: ["estima", "autonomia"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa",
      desc: "Notar um momento de comparação e responder a ele com uma pergunta.",
      goal: "Perceber que comparações mostram recortes, não o valor de alguém.",
      steps: ["Quando notar que está se comparando (redes, trabalho, aparência), pare por um instante.", "Pergunte: “o que estou comparando, exatamente? O que não estou vendo?”", "Anote um valor seu que essa comparação não mede."] },
    // Módulo E — confiança e espontaneidade
    { id: "e1", module: "E", name: "Uma pergunta a um atendente", skills: ["confianca", "coragem"], type: "pratica", period: "diaria", diff: 1, dur: 5, ctx: "comercio", safety: true, challenge: true,
      desc: "Fazer uma pergunta simples em uma loja ou serviço.",
      goal: "Praticar falar com desconhecidos em uma situação curta e previsível.",
      steps: ["Escolha uma pergunta real: onde fica um produto, se há outro tamanho.", "Faça a pergunta sem ensaiar demais.", "Ouça a resposta e agradeça.", "Repare no que aconteceu de fato."] },
    { id: "e2", module: "E", name: "Comentário espontâneo", skills: ["coragem", "confianca"], type: "pratica", period: "diaria", diff: 1, dur: 5, ctx: "trabalho", challenge: true,
      desc: "Fazer um comentário leve sobre algo do momento com alguém próximo.",
      goal: "Deixar uma frase sair sem revisá-la mil vezes antes.",
      steps: ["Em uma situação cotidiana, repare em algo do ambiente (o café, o clima, a música).", "Diga o comentário em voz alta, simples.", "Não precisa ser engraçado nem interessante. Só precisa ser dito."] },
    { id: "e3", module: "E", name: "Expressar uma opinião", skills: ["confianca", "autonomia"], type: "pratica", period: "semanal", diff: 2, dur: 10, ctx: "social", challenge: true,
      desc: "Dizer o que pensa sobre um assunto, mesmo que os outros pensem diferente.",
      goal: "Praticar a ideia de que discordar não ameaça seu valor.",
      steps: ["Em uma conversa, quando surgir um tema em que você tem uma opinião, diga-a.", "Use frases simples: “eu acho que…”, “eu prefiro…”.", "Não precisa convencer ninguém.", "Repare: o que aconteceu de fato depois?"] },
    { id: "e4", module: "E", name: "Iniciar uma conversa curta", skills: ["coragem", "confianca"], type: "pratica", period: "semanal", diff: 2, dur: 10, ctx: "social", safety: true, challenge: true,
      desc: "Puxar assunto com alguém em um contexto que já é social.",
      goal: "Experimentar começar uma interação sem garantia de como ela vai seguir.",
      steps: ["Escolha um contexto propício: fila de show, aula, evento, colega novo.", "Use algo do ambiente como ponte: “você já veio aqui antes?”.", "Deixe a conversa ter o tamanho que tiver. Curta também conta.", "Registre o que aconteceu e o que aprendeu."] },
    { id: "e5", module: "E", name: "Uma fala na conversa em grupo", skills: ["coragem", "atencao"], type: "pratica", period: "semanal", diff: 2, dur: 15, ctx: "social", safety: true, challenge: true,
      desc: "Em um grupo, contribuir ao menos uma vez com uma fala, pergunta ou história.",
      goal: "Participar em vez de apenas observar e se avaliar.",
      steps: ["Fique atento ao assunto do grupo, não a como você está sendo visto.", "Quando algo despertar interesse, fale. Uma pergunta é ótima.", "Se a fala sair “imperfeita”, siga a conversa normalmente.", "Repare no que aconteceu de fato."] },
    { id: "e6", module: "E", name: "Cantar junto", skills: ["coragem", "mindful"], type: "pratica", period: "semanal", diff: 2, dur: 10, ctx: "show", challenge: true,
      desc: "Cantar uma música junto com outras pessoas, no show, no carro ou numa roda.",
      goal: "Viver a música pela experiência, não pela impressão.",
      steps: ["Escolha uma música que você gosta.", "Cante junto, no volume que fizer sentido.", "Se a mente for para a plateia imaginária, volte para a letra e o som.", "Anote como foi participar."] },
    { id: "e7", module: "E", name: "Dançar uma música inteira", skills: ["coragem", "mindful", "estima"], type: "pratica", period: "semanal", diff: 3, dur: 5, ctx: "show", safety: true, challenge: true,
      desc: "Dançar do início ao fim de uma música, do seu jeito.",
      goal: "Mover o corpo pela música, sem coreografar a impressão.",
      steps: ["Pode começar em casa, depois numa festa ou show.", "Sinta o ritmo nos pés e nos ombros.", "Quando notar o “como estou parecendo?”, volte para o ritmo.", "Vá até o fim da música."] },
    { id: "e8", module: "E", name: "Escolher sem consultar", skills: ["autonomia", "confianca"], type: "pratica", period: "diaria", diff: 1, dur: 5, ctx: "casa", challenge: true,
      desc: "Tomar uma decisão pequena sem pedir opinião de ninguém.",
      goal: "Treinar escolhas baseadas no que você quer, não na aprovação.",
      steps: ["Escolha algo pequeno: a roupa, o prato, o filme, o caminho.", "Decida sem perguntar a ninguém e sem buscar avaliações.", "Note o impulso de confirmar, e siga com a escolha."] },
    { id: "e9", module: "E", name: "Sem replay depois", skills: ["mindful", "autonomia", "coragem"], type: "pratica", period: "semanal", diff: 2, dur: 10, ctx: "social", safety: true, challenge: true,
      desc: "Depois de uma interação, não revisar mentalmente o próprio desempenho.",
      goal: "Diminuir a análise pós-evento que alimenta a autocrítica.",
      steps: ["Após uma conversa ou encontro, perceba quando a mente começar o “replay”.", "Nomeie: “estou revisando de novo”.", "Volte para a próxima atividade com atenção total nela.", "Se o replay voltar, tudo bem. Repita o gesto de voltar."] },
    // Módulo F — autonomia e estoicismo
    { id: "f1", module: "F", name: "O que está sob meu controle", skills: ["autonomia"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa",
      desc: "Antes de uma situação social, separar o que depende de você do que não depende.",
      goal: "Colocar energia no que é seu: suas ações, atenção e valores.",
      steps: ["Pense em uma situação próxima.", "Liste em duas colunas: o que depende de mim / o que não depende.", "Escolha uma ação da primeira coluna para levar com você."] },
    { id: "f2", module: "F", name: "Revisão do dia, sem tribunal", skills: ["autonomia", "estima"], type: "reflexao", period: "diaria", diff: 1, dur: 5, ctx: "casa",
      desc: "Uma revisão curta à noite, com curiosidade e não com julgamento.",
      goal: "Aprender com o dia sem transformar a revisão em autocrítica.",
      steps: ["O que fiz hoje alinhado aos meus valores?", "Onde agi pela aprovação dos outros?", "O que eu gostaria de experimentar amanhã?", "Termine com algo que você reconhece em si."] },
    ...MORE_ACTIVITIES,
    ...AREA_ACTIVITIES
  ];

  const MINDFULNESS: Practice[] = [
    { id: "m1", name: "Atenção à respiração", skills: ["mindful", "autonomia"],
      goal: "Usar a respiração como âncora para perceber quando a mente se distrai, e voltar.",
      cues: ["Sente-se ou fique de pé de forma confortável.", "Perceba o ar entrando e saindo, sem mudar o ritmo.", "Escolha um ponto: narinas, peito ou barriga.", "A mente vai se distrair. Isso faz parte. Note para onde ela foi.", "Volte gentilmente para a próxima respiração.", "Não há respiração certa. Só esta, agora.", "Antes de terminar, amplie a atenção para o corpo inteiro."] },
    { id: "m2", name: "Consciência corporal", skills: ["mindful", "estima"],
      goal: "Perceber sensações no corpo com curiosidade, sem precisar mudá-las.",
      cues: ["Comece pelos pés. Note contato, temperatura, peso.", "Suba para as pernas e o quadril.", "Repare na barriga e no peito se movendo.", "Ombros, braços e mãos. Tensão também é uma sensação.", "Pescoço, rosto, mandíbula. Só observe.", "Se encontrar desconforto, deixe-o estar ali por um instante.", "Sinta o corpo inteiro, de uma vez, como um todo."] },
    { id: "m3", name: "Sons ao redor", skills: ["mindful", "atencao"],
      goal: "Treinar atenção externa ouvindo o ambiente como ele é.",
      cues: ["Feche os olhos ou deixe o olhar baixo.", "Perceba o som mais alto do ambiente.", "Agora procure um som mais distante.", "Repare nos sons mais sutis, perto de você.", "Deixe os sons chegarem e irem, sem nomear tudo.", "Quando a mente fizer comentários, volte para o som.", "Ouça o conjunto, como uma paisagem sonora."] },
    { id: "m4", name: "Observar pensamentos", skills: ["mindful", "autonomia"],
      goal: "Ver pensamentos como eventos mentais que passam, não como fatos ou ordens.",
      cues: ["Ancore-se em algumas respirações.", "Imagine que pensamentos são carros passando numa rua.", "Quando um pensamento surgir, apenas note: “um pensamento”.", "Pensamentos sobre como você parece? Também são carros.", "Você não precisa entrar no carro nem empurrá-lo.", "Se perceber que embarcou em um, só desça e volte à calçada.", "Termine com três respirações calmas."] },
    { id: "m5", name: "Atenção aberta", skills: ["mindful", "atencao"],
      goal: "Deixar a atenção ampla, recebendo sons, sensações e pensamentos sem escolher um.",
      cues: ["Comece com a respiração por alguns instantes.", "Agora abra a atenção: sons, corpo, luz, temperatura.", "Deixe o que for mais vivo aparecer.", "Não segure nada. Só perceba o que surge e passa.", "Se a mente se fixar em algo, solte e abra de novo.", "Você é o espaço onde tudo isso acontece.", "Volte devagar, notando o ambiente ao redor."] },
    { id: "m6", name: "Aceitação de sensações", skills: ["mindful", "confianca"],
      goal: "Fazer espaço para sensações desconfortáveis, como as da ansiedade, sem lutar contra elas.",
      cues: ["Lembre de uma situação social levemente desconfortável.", "Repare onde isso aparece no corpo: peito, estômago, rosto.", "Dê um nome simples: aperto, calor, agitação.", "Respire em direção a essa região, sem tentar desfazer nada.", "Diga mentalmente: “posso sentir isso e continuar”.", "A sensação pode mudar, ficar ou passar. Tudo bem.", "Volte para a respiração e para o ambiente."] }
  ];

  const LESSONS: Lesson[] = [
    { id: "l1", module: "A", title: "Atenção autofocada", skills: ["atencao"], mins: 3,
      body: ["Em situações sociais, a atenção tende a se virar para dentro: como estou parecendo, o que estou sentindo, se estou sendo notado. Isso se chama atenção autofocada.", "O problema não é olhar para dentro às vezes. É ficar preso ali. Quanto mais a atenção se volta para si, mais sinais de ansiedade aparecem, e mais eles parecem visíveis para os outros.", "A saída não é se esforçar para “não pensar em si”, e sim dar à atenção outro lugar para ir: a conversa, a música, a rua, a tarefa."],
      tryIt: "Na próxima vez que notar o foco em você, escolha um detalhe concreto do ambiente e fique nele por 10 segundos." },
    { id: "l2", module: "A", title: "O efeito holofote", skills: ["atencao", "autonomia"], mins: 3,
      body: ["Pesquisas de psicologia social mostram que tendemos a superestimar o quanto os outros reparam em nós: nossa roupa, um tropeço, um olhar.", "Isso acontece porque vivemos no centro da nossa experiência. Para os outros, somos parte do cenário, enquanto eles estão ocupados com as próprias preocupações.", "Saber disso não elimina a sensação de estar no palco, mas ajuda a tratá-la como uma sensação, não como um fato."],
      tryIt: "Num lugar público, repare quantas pessoas estão absorvidas no próprio celular, conversa ou pensamento." },
    { id: "l3", module: "A", title: "Comportamentos de segurança", skills: ["atencao", "confianca"], mins: 4,
      body: ["São coisas que fazemos para evitar que algo temido aconteça: desviar o olhar, ensaiar frases, segurar o celular, controlar a postura, falar pouco.", "No curto prazo parecem proteger. No longo prazo, mantêm a crença de que a situação era perigosa e que só passamos por ela graças à proteção.", "Reduzi-los aos poucos, de forma intencional e gradual, é uma das formas mais eficazes de descobrir o que acontece sem eles."],
      tryIt: "Liste três comportamentos de segurança que você usa. Escolha o mais leve para experimentar soltar esta semana." },
    { id: "l4", module: "A", title: "Monitorar o olhar", skills: ["atencao"], mins: 3,
      body: ["Controlar para onde os olhos vão é um comportamento de segurança comum: evitar olhar pessoas, calcular quanto tempo olhar, desviar ao ser notado.", "Esse controle consome muita atenção e, paradoxalmente, deixa o olhar menos natural.", "A proposta aqui não é forçar contato visual. É permitir que o olhar se mova como se move numa paisagem, sem vigilância."],
      tryIt: "Faça a missão “Deixar o olhar acontecer” em um trajeto curto." },
    { id: "l5", module: "A", title: "Participar, não fiscalizar", skills: ["atencao", "mindful"], mins: 3,
      body: ["Atenção externa não é vigiar o ambiente procurando sinais de julgamento. Isso é só outra forma de monitoramento.", "Atenção externa é participar: provar a comida, ouvir a banda, acompanhar a história do amigo.", "Uma boa pergunta: minha atenção está no que estou fazendo ou em como estou sendo visto fazendo?"],
      tryIt: "Em uma refeição fora de casa, foque no sabor e na conversa por alguns minutos." },
    { id: "l6", module: "A", title: "Ser percebido é aceitável", skills: ["atencao", "autonomia", "estima"], mins: 3,
      body: ["Pessoas podem olhar, notar um gesto ou formar uma opinião. Isso é parte de existir em público, e não está sob nosso controle.", "Aceitar isso não é gostar ou concordar. É parar de gastar energia tentando impedir algo que não depende de nós.", "Quando a necessidade de controlar a impressão diminui, sobra mais espaço para viver a situação."],
      tryIt: "Repita mentalmente em um lugar público: “as pessoas podem me ver, e eu posso continuar”." },
    { id: "l7", module: "B", title: "Mindfulness não é esvaziar a mente", skills: ["mindful"], mins: 3,
      body: ["Uma ideia comum é que meditar é parar de pensar ou ficar relaxado. Não é.", "Mindfulness é perceber o que está acontecendo, inclusive pensamentos e tensão, sem brigar com isso e sem seguir tudo no automático.", "Uma prática em que a mente fugiu vinte vezes e você voltou vinte vezes é uma ótima prática."],
      tryIt: "Faça a prática “Observar pensamentos” de 2 minutos." },
    { id: "l8", module: "C", title: "Como funciona um experimento", skills: ["confianca", "autonomia"], mins: 4,
      body: ["Na TCC, experimentos comportamentais testam previsões na prática. Em vez de discutir com o medo, você o transforma numa pergunta.", "O roteiro: qual a situação, o que eu prevejo que vai acontecer, o que faço para me proteger, o que vou experimentar fazer diferente, o que aconteceu de fato, o que aprendi.", "O objetivo não é sentir menos ansiedade durante o experimento. É aprender algo novo sobre a situação e sobre você."],
      tryIt: "Crie um experimento no Laboratório, mesmo que só planeje por enquanto." },
    { id: "l9", module: "C", title: "Fatos e interpretações", skills: ["autonomia", "mindful"], mins: 3,
      body: ["“Uma pessoa olhou para mim por dois segundos” é um fato observado. “Ela achou estranho” é uma interpretação.", "A ansiedade mistura as duas coisas e apresenta interpretações como se fossem fatos.", "Não temos acesso ao que outra pessoa pensou. Podemos registrar o que vimos e ouvir, e reconhecer que o resto é hipótese."],
      tryIt: "Pense em uma situação recente e separe em duas colunas: o que vi de fato / o que imaginei." },
    { id: "l10", module: "D", title: "Autoestima sem condição", skills: ["estima"], mins: 3,
      body: ["Muita autoestima é condicional: valho se for aprovado, produtivo, bonito, interessante.", "Essa autoestima oscila com cada olhar e cada resultado. Uma alternativa é uma base de autovalorização que não precise ser conquistada a cada dia.", "Você pode se sentir inseguro e, ao mesmo tempo, reconhecer que tem valor. As duas coisas cabem juntas."],
      tryIt: "Registre no Inventário de Valor algo seu que não tem a ver com aparência nem aprovação." },
    { id: "l11", module: "D", title: "Autocompaixão não é moleza", skills: ["estima", "mindful"], mins: 3,
      body: ["Autocompaixão é tratar a si mesmo com o cuidado que você daria a alguém de quem gosta, especialmente em momentos difíceis.", "Não é desistir de crescer. Pesquisas sugerem que pessoas mais autocompassivas tendem a tentar de novo com mais facilidade depois de errar.", "Três elementos ajudam: notar o sofrimento, lembrar que dificuldades são parte da experiência humana, e responder com gentileza."],
      tryIt: "Faça a missão “Carta de autocompaixão”." },
    { id: "l12", module: "D", title: "Comparação social", skills: ["estima", "autonomia"], mins: 3,
      body: ["Comparar-se é automático. O problema é que comparamos nosso bastidor com o palco dos outros.", "A comparação mede uma dimensão de cada vez (aparência, sucesso, desenvoltura) e ignora todo o resto.", "Perceber a comparação e perguntar o que ela não está vendo já reduz seu peso."],
      tryIt: "Faça a missão “Pausa na comparação” na próxima vez que notar uma." },
    { id: "l13", module: "E", title: "A confiança vem depois", skills: ["confianca", "coragem"], mins: 3,
      body: ["É comum esperar se sentir confiante para então agir. Na prática, a ordem costuma ser inversa: a confiança cresce depois de agir algumas vezes.", "Autoconfiança, aqui, é a disposição de agir com incerteza, não a ausência de dúvida.", "Comece por desafios pequenos. Cada um é um voto a favor de “eu consigo agir mesmo sem garantia”."],
      tryIt: "Escolha um desafio leve na aba Desafios." },
    { id: "l14", module: "E", title: "O replay depois do evento", skills: ["mindful", "estima"], mins: 3,
      body: ["Depois de interações, muita gente revisa tudo mentalmente: o que disse, como soou, o que deveria ter feito.", "Esse replay costuma focar nos piores momentos e reforça a ideia de que fomos mal, mesmo quando não há evidência disso.", "Notar o replay e voltar para o presente é um treino de mindfulness aplicado."],
      tryIt: "Experimente o desafio “Sem replay depois”." },
    { id: "l15", module: "F", title: "De quem é esta tarefa?", skills: ["autonomia", "estima"], mins: 4,
      body: ["Uma ideia da psicologia de Alfred Adler, popularizada em livros recentes, é a separação de tarefas: distinguir o que é tarefa minha do que é tarefa do outro.", "Como eu ajo é tarefa minha. O que outra pessoa pensa sobre isso é tarefa dela. Tentar controlar a tarefa do outro gera dependência de aprovação.", "Isso não é indiferença. É poder se importar com as pessoas sem entregar a elas o direito de definir seu valor."],
      tryIt: "Diante de uma preocupação com a opinião de alguém, pergunte: “de quem é esta tarefa?”." }
  ];

  const STOIC: Stoic[] = [
    { id: "s1", author: "Epicteto", concept: "A dicotomia do controle", skills: ["autonomia"],
      explain: "Algumas coisas dependem de nós (nossos julgamentos, escolhas e ações), outras não (a opinião alheia, a reputação, o que os outros fazem).",
      apply: "Não controlo o que as pessoas pensam quando entro num restaurante. Controlo se entro, como trato as pessoas e onde coloco minha atenção.",
      question: "Na situação que me preocupa hoje, o que é realmente meu?",
      action: "Antes de sair, escolha uma ação que depende só de você e leve-a como foco." },
    { id: "s2", author: "Epicteto", concept: "Não são as coisas, são os julgamentos", skills: ["autonomia", "mindful"],
      explain: "O que nos perturba costuma ser o julgamento que fazemos sobre os eventos, mais do que os eventos em si.",
      apply: "Alguém olhou para mim. O olhar é o evento. “Ele me achou estranho” é o julgamento que eu adicionei.",
      question: "Que julgamento estou colocando sobre este evento?",
      action: "Escreva um evento recente em uma frase neutra, sem adjetivos." },
    { id: "s3", author: "Epicteto", concept: "Aceitar parecer iniciante", skills: ["coragem", "confianca"],
      explain: "Epicteto sugeria que, para progredir, é preciso aceitar parecer tolo ou ingênuo por um tempo aos olhos dos outros.",
      apply: "Dançar sem saber dançar, puxar assunto sem saber como, perguntar algo óbvio. Parecer iniciante é o preço de aprender.",
      question: "O que eu faria se aceitasse parecer iniciante por um tempo?",
      action: "Faça uma coisa esta semana em que você é claramente iniciante." },
    { id: "s4", author: "Marco Aurélio", concept: "A visão do alto", skills: ["autonomia", "mindful"],
      explain: "Marco Aurélio se imaginava olhando a vida de muito alto: cidades, multidões, séculos. Do alto, as preocupações ganham outra proporção.",
      apply: "Do alto do shopping lotado, meu olhar cruzando com o de alguém é um ponto mínimo em um dia cheio de vidas.",
      question: "Como esta situação parece vista de bem longe, ou daqui a um ano?",
      action: "Em um lugar movimentado, imagine a cena vista de cima por alguns segundos." },
    { id: "s5", author: "Marco Aurélio", concept: "Fazer bem a tarefa do momento", skills: ["atencao", "confianca"],
      explain: "Ele lembrava a si mesmo de fazer cada ação como se fosse a única, com atenção e sem pressa, deixando de lado a preocupação com aplausos.",
      apply: "Na conversa, a tarefa do momento é ouvir e responder. Não é produzir uma boa impressão.",
      question: "Qual é a tarefa deste momento, e como seria fazê-la por inteiro?",
      action: "Escolha uma atividade de hoje e faça-a com atenção total, sem se avaliar." },
    { id: "s6", author: "Marco Aurélio", concept: "A opinião alheia pertence ao outro", skills: ["autonomia", "estima"],
      explain: "Ele observava que gastamos muito tempo pensando no que os outros pensam de nós, e que isso tira tempo de viver de acordo com o que valorizamos.",
      apply: "Posso deixar que pensem o que quiserem e voltar minha energia para agir como quero agir.",
      question: "Quanto tempo hoje gastei imaginando a opinião dos outros?",
      action: "Quando notar esse pensamento, troque-o por uma pergunta: “o que eu valorizo aqui?”." },
    { id: "s7", author: "Sêneca", concept: "Sofremos mais na imaginação", skills: ["autonomia", "confianca"],
      explain: "Sêneca escreveu a um amigo que muitas vezes nos assustamos mais com o que imaginamos do que com o que de fato acontece.",
      apply: "A noite antes de um evento costuma ser pior que o evento. A previsão é um filme, não o que vai passar.",
      question: "Estou reagindo ao que está acontecendo ou ao que imagino que vai acontecer?",
      action: "Faça um experimento no Laboratório e compare previsão e realidade." },
    { id: "s8", author: "Sêneca", concept: "A revisão da noite", skills: ["autonomia", "estima"],
      explain: "Sêneca descreve o hábito de revisar o dia à noite, com honestidade e sem crueldade: o que fiz bem, onde posso melhorar.",
      apply: "Em vez de replay ansioso das interações, uma revisão curta e gentil, focada em aprendizado.",
      question: "O que aprendi hoje que vale levar para amanhã?",
      action: "Faça a missão “Revisão do dia, sem tribunal”." },
    { id: "s9", author: "Sêneca", concept: "A vida não é curta, nós a desperdiçamos", skills: ["coragem", "autonomia"],
      explain: "Em um de seus ensaios, Sêneca argumenta que a vida é longa o bastante se a usamos bem, e que adiamos viver esperando o momento ideal.",
      apply: "Esperar não sentir ansiedade para ir ao show é adiar a vida por uma condição que talvez nunca chegue.",
      question: "O que estou adiando até me sentir pronto?",
      action: "Escolha uma coisa adiada e dê o primeiro passo, por menor que seja." }
  ];

  const INVENTORY_CATS: InventoryCat[] = [
    { id: "qualidades", label: "Qualidades", hint: "Ex.: sou leal com os amigos" },
    { id: "atitudes", label: "Atitudes que admiro em mim", hint: "Ex.: peço desculpas quando erro" },
    { id: "autorrespeito", label: "Momentos de autorrespeito", hint: "Ex.: disse não a algo que não queria" },
    { id: "conquistas", label: "Conquistas", hint: "Ex.: terminei um projeto difícil" },
    { id: "valores", label: "Valores pessoais", hint: "Ex.: curiosidade, honestidade" },
    { id: "alem", label: "Além da aparência e aprovação", hint: "Ex.: sei ouvir com atenção" }
  ];

  const REFLECTIONS: string[] = [
    "Estou me sentindo inseguro ou realmente sou menos capaz?",
    "Meu valor depende da maneira como alguém me percebe?",
    "Se eu não precisasse impressionar ninguém, como agiria?",
    "O que eu faria hoje se a opinião dos outros pesasse menos?",
    "Que qualidade minha aparece quando ninguém está olhando?",
    "Que comportamento de segurança eu poderia soltar um pouco esta semana?",
    "Quando foi a última vez que participei de algo sem me avaliar?",
    "O que é meu controlar nesta situação, e o que não é?"
  ];

  const SAFETY_SUGGESTIONS: string[] = ["Evitar olhar", "Controlar a direção dos olhos", "Tentar parecer natural", "Ajustar postura", "Ficar no celular", "Ensaiar frases", "Falar pouco", "Sair cedo", "Ficar perto de quem conheço", "Esconder as mãos", "Revisar depois (replay)", "Pedir confirmação"];

  const BOOKS: CatalogBook[] = [
    { id: "b1", title: "Overcoming Social Anxiety and Shyness", author: "Gillian Butler", unit: "páginas", total: 320,
      summary: "Guia prático de TCC para ansiedade social: como funcionam pensamentos automáticos, atenção autofocada e comportamentos de segurança, com exercícios para cada um.", skills: ["atencao", "confianca"] },
    { id: "b2", title: "Manual (Enchiridion)", author: "Epicteto", unit: "capítulos", total: 53,
      summary: "Coletânea curta de ensinamentos estoicos, organizada por um aluno, centrada no que depende ou não de nós.", skills: ["autonomia"] },
    { id: "b3", title: "Meditações", author: "Marco Aurélio", unit: "livros", total: 12,
      summary: "Anotações pessoais de um imperador para si mesmo, sobre dever, impermanência e como agir bem.", skills: ["autonomia", "mindful"] },
    { id: "b4", title: "A Coragem de Não Agradar", author: "Ichiro Kishimi e Fumitake Koga", unit: "noites", total: 5,
      summary: "Diálogo entre um jovem e um filósofo que apresenta a psicologia de Adler: separação de tarefas, liberdade e coragem de ser não aprovado.", skills: ["autonomia", "estima"] },
    { id: "b5", title: "Sobre a Brevidade da Vida", author: "Sêneca", unit: "capítulos", total: 20,
      summary: "Ensaio sobre como usamos o tempo, e sobre o risco de adiar a vida.", skills: ["coragem", "autonomia"] }
  ];

  const ACHIEVEMENTS: Achievement[] = [
    { id: "first", name: "Primeiro passo", desc: "Concluir qualquer atividade." },
    { id: "lab1", name: "Cientista curioso", desc: "Concluir o primeiro experimento." },
    { id: "lab5", name: "Laboratório ativo", desc: "Concluir 5 experimentos." },
    { id: "mind5", name: "Presença", desc: "Fazer 5 práticas de mindfulness." },
    { id: "mind15", name: "Mente aberta", desc: "Fazer 15 práticas de mindfulness." },
    { id: "inv5", name: "Inventário iniciado", desc: "Registrar 5 itens no Inventário de Valor." },
    { id: "read3", name: "Leitor", desc: "Registrar leitura 3 vezes." },
    { id: "stoic3", name: "Filósofo prático", desc: "Estudar 3 conteúdos estoicos." },
    { id: "areas6", name: "Explorador de áreas", desc: "Praticar os 6 atributos." },
    { id: "safety3", name: "Menos escudo", desc: "Reduzir um comportamento de segurança 3 vezes." },
    { id: "journal5", name: "Diário vivo", desc: "Escrever 5 registros no diário." },
    { id: "return", name: "Recomeço", desc: "Voltar a praticar depois de uma pausa de 7 dias ou mais. Voltar é o que importa." },
    { id: "learn10", name: "Aprendiz", desc: "Registrar 10 aprendizados." },
    { id: "brave", name: "Subida íngreme", desc: "Concluir um desafio de dificuldade intensa." }
  ];

  const PRINCIPLE = "Não preciso eliminar a ansiedade, controlar meus pensamentos ou garantir a aprovação das pessoas para participar da vida.";

  return { SKILLS, XP_TYPES, LEVELS, REGIONS, CONTEXTS, ACTIVITIES, MINDFULNESS, LESSONS, STOIC, INVENTORY_CATS, REFLECTIONS, SAFETY_SUGGESTIONS, BOOKS, ACHIEVEMENTS, PRINCIPLE };
})();
