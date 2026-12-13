"use client";
/* Bestiário e Cartas de Aprendizado. Monstros são padrões de pensamento, nunca pessoas. */
import { useState, type ReactNode } from "react";
import { ITEM_BY_ID, MONSTERS, MONSTER_BY_ID, bestiary, capReached, monstersToAsk, suggestMonsters, type Monster, type MonsterAskCtx, type ThoughtRecord } from "@desenvolva/shared";
import { setMonsterAsk } from "@/lib/monster-ask";
import { api } from "@/lib/api";
import { useApp } from "./app-context";
import { MonsterSprite } from "./pixel";
import { Icon, ago } from "./ui";
import { RuminationPath } from "./rumination";

/** Carta: o monstro e a sua resposta a ele. */
export function LearningCard({ monsterId, rec, small }: { monsterId: string; rec: ThoughtRecord; small?: boolean }) {
  const m = MONSTER_BY_ID[monsterId];
  if (!m) return null;
  return (
    <figure className={`lcard ${small ? "small" : ""}`} style={{ ["--mc" as string]: m.look.body }}>
      <div className="art"><MonsterSprite m={m} size={small ? 40 : 64} /></div>
      <figcaption>
        <span className="xs mut">Carta · {m.name}</span>
        <q>{rec.response}</q>
        <span className="xs dim">{KIND_LABEL[rec.kind] ?? KIND_LABEL.visao}</span>
      </figcaption>
    </figure>
  );
}

/** Carta grande (Bestiário): o monstro e, como efeito, a sua resposta, para reler quando ele voltar. */
function BigCard({ m, rec, wins }: { m: Monster; rec: ThoughtRecord; wins: number }) {
  return (
    <figure className="bigcard" style={{ ["--mc" as string]: m.look.body }}>
      <div className="in">
        <div className="row between" style={{ alignItems: "baseline" }}><b className="nm">Carta {m.name}</b><span className="xs gold">{wins} {wins === 1 ? "vitória" : "vitórias"}</span></div>
        <div className="art"><MonsterSprite m={m} size={104} /></div>
        <figcaption>
          <span className="xs mut">{m.pattern}</span>
          <span className="effect"><span className="lab">Efeito da carta · sua resposta</span><q>{rec.response}</q><span className="xs mut">{KIND_LABEL[rec.kind] ?? KIND_LABEL.visao}</span></span>
        </figcaption>
      </div>
    </figure>
  );
}

type Kind = ThoughtRecord["kind"];
const KIND_LABEL: Record<Kind, string> = { visao: "Pensei de outro jeito", acao: "Fiz mesmo assim", nada: "Nem aconteceu · o que percebi" };

/** As três formas de responder ao monstro, com o campo de texto que cada uma pede. */
const KINDS: { id: Kind; title: string; desc: string; hint: string; ask: string; example: string }[] = [
  { id: "visao", title: "Pensei de outro jeito", desc: "Você trocou o pensamento por um mais realista.",
    hint: "em vez de “vai dar tudo errado”, “talvez algo saia errado, e eu consigo lidar”.",
    ask: "Qual foi o outro jeito de pensar?", example: "Talvez algo saia errado, e eu consigo lidar com isso." },
  { id: "acao", title: "Fiz mesmo assim", desc: "O pensamento apareceu e você agiu mesmo assim.",
    hint: "fiquei nervoso e mandei a mensagem mesmo assim.",
    ask: "O que você fez?", example: "Apresentei sem decorar o texto inteiro." },
  { id: "nada", title: "Nem aconteceu", desc: "A situação não chegou a acontecer: foi cancelada, adiada ou você não foi.",
    hint: "o encontro foi cancelado e percebi que me preocupei antes da hora.",
    ask: "O que você percebeu?", example: "A apresentação foi adiada. Percebi que me preocupei por algo que nem chegou." }
];

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="tstep" aria-label={`Passo ${n}: ${title}`}>
      <h3><span className="num" aria-hidden="true">{n}</span>{title}</h3>
      {children}
    </section>
  );
}

/** Pergunta para escrever outra visão quando não há monstro escolhido. */
const FREE_QUESTION = "Que outra explicação existe? O que eu diria a um amigo que pensasse isso?";

/** Registrar pensamento em 3 passos: o pensamento (e, se quiser, o monstro parecido), como você respondeu, registrar.
    Começa pelo que a pessoa escreveu; o monstro é sugestão opcional. Spec: docs/specs/registro-livre.md */
export function ThoughtSheet({ monsterId }: { monsterId?: string }) {
  const { state, reward } = useApp();
  const [mid, setMid] = useState(monsterId ?? "");
  const [thought, setThought] = useState("");
  const [response, setResponse] = useState("");
  const [kind, setKind] = useState<Kind>("visao");
  const [busy, setBusy] = useState(false);
  const m = MONSTER_BY_ID[mid];
  const capped = capReached(state, "thought");
  const first = m && !state.rpg.cards[m.id];
  const k = KINDS.find(x => x.id === kind)!;
  const sugg = m ? [] : suggestMonsters(thought);
  const save = async () => {
    setBusy(true);
    const msg = !m ? "Pensamento registrado." : first ? `Primeira vitória sobre ${m.name}: carta nova!` : `${m.name} vencido.`;
    await reward(api("/rpg/thoughts", { method: "POST", body: { monsterId: m ? mid : "", thought, response, kind } }), msg);
    setBusy(false);
  };
  return (
    <>
      <p className="xs mut">Registrar pensamento</p>
      <h2>O que passou na sua cabeça?</h2>
      <p className="mut sm" style={{ margin: "6px 0 0" }}>Escreva do seu jeito e responda com uma frase. Dar nome ao padrão é opcional.</p>
      <div className="stack" style={{ marginTop: 14 }}>
        <Step n={1} title="O pensamento">
          <label className="f">Do jeito que veio, mesmo que pareça bobo.
            <textarea value={thought} onChange={e => setThought(e.target.value)} maxLength={500} rows={2} placeholder={`Ex.: ${m ? m.says[0] : "E se der tudo errado?"}`} />
          </label>
          {m ? (
            <div className="mopt sel" data-testid="thought-monster">
              <MonsterSprite m={m} size={40} />
              <span className="tx"><b>{m.name}</b><span>{m.pattern}: {m.desc}</span></span>
              <button type="button" className="link xs" style={{ marginLeft: "auto", flex: "none" }} onClick={() => setMid("")}>Tirar</button>
            </div>
          ) : <>
            <p className="sm" style={{ margin: "4px 0 0" }}><b>Parece com algum destes?</b> <span className="mut">Opcional.</span></p>
            {sugg.length > 0 && <div className="stack" role="group" aria-label="Monstros parecidos" data-testid="thought-suggest" style={{ gap: 8 }}>{sugg.map(x => (
              <button key={x.id} type="button" className="mopt" onClick={() => setMid(x.id)}>
                <MonsterSprite m={x} size={40} />
                <span className="tx"><b>{x.name}</b><span>“{x.says[0]}”</span></span>
              </button>
            ))}</div>}
            <p className="xs mut">{sugg.length ? "Se nenhum encaixa, tudo bem: siga sem monstro." : thought.trim() ? "Nenhum padrão parecido. Tudo bem: siga sem monstro." : "Escreva o pensamento e o app sugere até 3, se algum parecer. Sem nenhum, tudo bem."}</p>
            <details className="mall">
              <summary className="link sm">Ver todos os padrões ({MONSTERS.length})</summary>
              <div className="mgrid" role="group" aria-label="Monstros" style={{ marginTop: 8 }}>{MONSTERS.map(x => (
                <button key={x.id} type="button" className="mopt" onClick={() => setMid(x.id)}>
                  <MonsterSprite m={x} size={40} />
                  <span className="tx"><b>{x.name}</b><span>“{x.says[0]}”</span></span>
                </button>
              ))}</div>
            </details>
          </>}
        </Step>
        <Step n={2} title="Como você respondeu">
          <div role="radiogroup" aria-label="Como você respondeu" className="kopts">{KINDS.map(x => (
            <button key={x.id} type="button" role="radio" aria-checked={kind === x.id} className={`kopt ${kind === x.id ? "sel" : ""}`} onClick={() => setKind(x.id)}>
              <span className="dot" aria-hidden="true" /><span className="tx"><b>{x.title}</b><span>{x.desc}</span><i className="ex">Ex.: {x.hint}</i></span>
            </button>
          ))}</div>
          <label className="f">{k.ask} Uma frase basta.
            <textarea value={response} onChange={e => setResponse(e.target.value)} maxLength={1000} rows={2} required placeholder={`Ex.: ${k.example}`} />
          </label>
          {kind === "visao" && <p className="xs mut">Se travar, pergunte a si: {m ? m.question : FREE_QUESTION}</p>}
          {kind === "nada" && <p className="xs mut">Vale do mesmo jeito. Perceber quanto o pensamento ocupou antes da hora já é um passo.</p>}
        </Step>
        <Step n={3} title="Registrar">
          <button className="btn pri full" disabled={busy || !response.trim()} onClick={save}>{busy ? "Salvando…" : response.trim() ? "Registrar" : "Escreva uma frase no passo 2"}</button>
          <p className="xs dim">{capped ? "Você já ganhou o XP de pensamentos de hoje. O registro é guardado do mesmo jeito." : `Vale XP de reflexão (até 3 por dia), com ou sem monstro.${m ? " A primeira vez com cada monstro vira uma carta." : ""} O que conta é nomear e responder, não sentir menos ansiedade.`}</p>
        </Step>
      </div>
    </>
  );
}

/** Depois de concluir algo: algum destes monstrinhos apareceu? Um toque para pular. */
export function MonsterAsk({ ctx }: { ctx: MonsterAskCtx }) {
  const { state, sheet, closeSheet, toast } = useApp();
  const list = monstersToAsk(ctx, state.rpg.thoughts);
  const off = () => { setMonsterAsk(false); closeSheet(); toast("Tudo bem, não pergunto mais. Dá para ligar de novo no Perfil.", "check", 3600); };
  return (
    <>
      <p className="xs mut">Antes de seguir · só se quiser</p>
      <h2>Algum destes monstrinhos apareceu?</h2>
      <p className="mut sm" style={{ margin: "6px 0 14px" }}>Pode ter sido antes, durante ou depois. Dar nome ao pensamento e escrever uma frase vale XP de reflexão.</p>
      <div className="stack" role="group" aria-label="Monstros que podem ter aparecido" style={{ gap: 8 }}>{list.map(m => (
        <button key={m.id} type="button" className="mopt" onClick={() => sheet(<ThoughtSheet monsterId={m.id} />)}>
          <MonsterSprite m={m} size={48} />
          <span className="tx"><b>{m.name}</b><span>“{m.says[0]}”</span></span>
        </button>
      ))}</div>
      <div className="row wrap" style={{ marginTop: 14, gap: 8 }}>
        <button className="btn" onClick={() => sheet(<ThoughtSheet />)}>Outro pensamento</button>
        <button className="btn" onClick={closeSheet}>Nenhum</button>
        <button className="btn" onClick={closeSheet}>Agora não</button>
      </div>
      <button className="link xs" style={{ marginTop: 12 }} onClick={off}>Não perguntar mais</button>
    </>
  );
}

export function MonsterSheet({ id }: { id: string }) {
  const { state, sheet, run } = useApp();
  const b = bestiary(state.rpg).find(x => x.monster.id === id)!;
  const m = b.monster;
  return (
    <>
      <div className="row" style={{ alignItems: "center", marginBottom: 8 }}>
        <MonsterSprite m={m} size={72} known={b.known} />
        <div><p className="xs mut">{m.pattern}</p><h2>{m.name}</h2>{b.known && <span className="chip sel">Conhecido</span>}</div>
      </div>
      <p className="mut">{m.desc}</p>
      <p className="sm" style={{ margin: "10px 0" }}>Costuma dizer: {m.says.map(x => `“${x}”`).join(" ")}</p>
      {b.card && <><h3 style={{ fontSize: 15, margin: "14px 0 10px" }}>Sua carta</h3><BigCard m={m} rec={b.card} wins={b.records.length} /></>}
      {b.records.length > 1 && <>
        <h3 style={{ fontSize: 15, margin: "16px 0 6px" }}>Outras respostas suas</h3>
        <div className="list">{b.records.filter(r => r.id !== b.card?.id).map(r => (
          <div key={r.id} className="li" style={{ alignItems: "flex-start" }}>
            <div className="tx"><b style={{ fontWeight: 400, whiteSpace: "normal" }}>{r.response}</b><span>{ago(r.ts)}</span></div>
            <button className="btn sm" onClick={() => run(api(`/rpg/cards/${m.id}`, { method: "PUT", body: { thoughtId: r.id } }), "Carta atualizada.")}>Usar na carta</button>
          </div>
        ))}</div>
      </>}
      <button className="btn pri full" style={{ marginTop: 16 }} onClick={() => sheet(<ThoughtSheet monsterId={m.id} />)}>{b.known ? "Responder de novo" : "Registrar este pensamento"}</button>
      {m.id === "remoedor" && <button className="btn full" style={{ marginTop: 8 }} onClick={() => sheet(<RuminationPath />)}><Icon n="shuffle" />Caminho “Estou remoendo” (3 passos)</button>}
    </>
  );
}

export function Bestiary() {
  const { state, sheet } = useApp();
  const list = bestiary(state.rpg);
  const known = list.filter(b => b.known).length;
  return (
    <>
      <button className="btn pri big" style={{ marginTop: 6 }} onClick={() => sheet(<ThoughtSheet />)}><Icon n="eye" />Registrar um pensamento</button>
      <p className="xs dim" style={{ margin: "8px 2px 0" }}>Monstros são padrões de pensamento, nunca pessoas. Registrar é escrever o pensamento e uma frase de resposta: outro jeito de pensar, o que você fez mesmo assim, ou o que percebeu se a situação nem aconteceu. Dar nome ao monstro é opcional.</p>
      <div className="row between wrap" style={{ margin: "24px 0 10px", gap: 8 }}>
        <h2 className="sec-t" style={{ margin: 0 }}>Bestiário</h2>
        <span className="chip">{known} de {list.length}</span>
      </div>
      <p className="mut sm" style={{ marginBottom: 12 }}>{known ? "Toque num monstro para ver a sua carta." : "Quando um aparecer, dê nome a ele e responda."} Cada primeira vitória vira uma carta com a sua resposta. Os que você ainda não viu ficam como silhueta, sem pressa.</p>
      <div className="beasts">{list.map(b => (
        <button key={b.monster.id} className={`beast ${b.known ? "" : "off"} ${b.card ? "card-on" : ""}`} onClick={() => sheet(<MonsterSheet id={b.monster.id} />)}>
          <MonsterSprite m={b.monster} size={56} known={b.known} />
          <b>{b.monster.name}</b>
          <span className={`xs ${b.card ? "gold" : "mut"}`}>{b.known ? (b.card ? "Carta obtida" : "Conhecido") : "Ainda não visto"}</span>
        </button>
      ))}</div>
    </>
  );
}
