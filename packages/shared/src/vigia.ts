/* Guia de 1 minuto "Modo vigia" (spec docs/specs/habitos-do-dia-a-dia.md).
   Para usar NA HORA em que a pessoa se pega se vigiando, checando o lugar ou achando que estão olhando.
   Um passo por tela, só tocar em "Próximo". Nada aqui dá ou tira XP. */

export interface VigiaStep { id: string; title: string; text: string; /** coisas para marcar com um toque */ checks?: string[] }

export const VIGIA_STEPS: VigiaStep[] = [
  { id: "nome", title: "Dê nome", text: "Diga para si: “estou no modo vigia”. É um hábito da mente, não um perigo. Não precisa brigar com ele." },
  { id: "corpo", title: "Solte o corpo", text: "Solte os ombros e a mandíbula. Solte o ar devagar, mais devagar do que puxou." },
  { id: "fora", title: "Três coisas de fora", text: "Repare em três coisas fora de você. Toque em cada uma quando notar.", checks: ["Uma coisa que eu vejo", "Um som que eu ouço", "O que minhas mãos sentem"] },
  { id: "conta", title: "Confira na hora", text: "Se vier “estão me olhando”: conte quantas pessoas estão olhando para você agora, de verdade. Quase sempre é bem menos do que parece." },
  { id: "volta", title: "Volte para o que fazia", text: "Continue o que você estava fazendo, com a atenção nisso. Se estava falando baixo, diga a próxima frase no seu volume normal." }
];

export const VIGIA_END = "Pronto. Se a tensão voltar, faça de novo: ela vai e volta, e tudo bem. O que treina é voltar.";
