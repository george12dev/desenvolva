"use client";
/* Chefes e mentores. Um chefe é uma situação real que VOCÊ escolhe, dividida em degraus.
   A "vida" do chefe são degraus, nunca o quanto de ansiedade você sentiu. Nada aqui tem prazo. */
import { useState } from "react";
import { ADVANCE_AT, BOSS_TEMPLATES, CLASSES, CLASS_BY_ID, DROP_BY_ID, ITEMS, MENTORS, MENTOR_BY_ID, MONSTERS, ITEM_BY_ID, bossHp, mentorsFor, questStatus, REPICK_DAYS, skillPoints, type Boss, type Mentor } from "@desenvolva/shared";
import { api } from "@/lib/api";
import { useApp } from "./app-context";
import { ClassChoice, useChar } from "./character";
import { GearTips } from "./equipment";
import { BossSprite, CharacterSprite, DropIcon, ItemIcon, MentorSprite, MonsterSprite } from "./pixel";
import { ThoughtSheet } from "./bestiary";
import { Bar, Icon } from "./ui";
import { TrainingGround } from "./scenes";

const REGION_IDS = ["floresta", "vale", "montanhas", "jardim", "templo", "horizonte"] as const;
type RegionId = (typeof REGION_IDS)[number];

/** Cor do chefe: a da habilidade ligada à região. */
function useBossColor() {
  const { content } = useApp();
  return (region: string) => content.skills.find(s => s.id === content.regions.find(r => r.id === region)?.skill)?.color ?? "#d9707a";
}

function useRegionNames() {
  const { content } = useApp();
  return Object.fromEntries(content.regions.map(r => [r.id, r.name])) as Record<string, string>;
}

/* ---------- mentores ---------- */
/** Missões aceitas e ainda não concluídas. */
function useActiveQuests() {
  const { state } = useApp();
  return MENTORS.map(m => ({ m, st: questStatus(state, m, state.rpg.quests[m.id]) })).filter(x => x.st.started && !x.st.done);
}
/** Limite suave: com 3 ativas o app sugere focar nelas, mas não bloqueia (não há como pausar uma missão). */
const ACTIVE_SOFT_MAX = 3;

export function MentorSheet({ id }: { id: string }) {
  const { state, run } = useApp();
  const m = MENTOR_BY_ID[id];
  const st = questStatus(state, m, state.rpg.quests[m.id]);
  const busy = useActiveQuests().length >= ACTIVE_SOFT_MAX;
  const reward = ITEM_BY_ID[m.reward];
  return (
    <>
      <div className="row" style={{ alignItems: "center", marginBottom: 8 }}>
        <MentorSprite m={m} size={72} />
        <div><p className="xs mut">{m.role}</p><h2>{m.name}</h2></div>
      </div>
      <p className="mut">“{st.done ? m.farewell : m.intro}”</p>
      <h3 style={{ fontSize: 15, margin: "16px 0 6px" }}>Missões</h3>
      <div className="list">{m.quests.map((q, i) => {
        const done = st.started && (st.done || i < st.step), cur = st.started && !st.done && i === st.step;
        const p = st.progress[i];
        return (
          <div key={i} className="li" style={{ alignItems: "flex-start", opacity: st.started && !done && !cur ? 0.55 : 1 }}>
            <span className="ic"><Icon n={done ? "check" : cur ? "target" : "lock"} /></span>
            <div className="tx"><b>{q.title}</b><span style={{ whiteSpace: "normal" }}>{q.text}</span>
              {cur && p.need > 1 && <span className="xs">{Math.min(p.have, p.need)} de {p.need}</span>}</div>
          </div>
        );
      })}</div>
      <div className="note row" style={{ margin: "14px 0", alignItems: "center" }}>
        <ItemIcon slot={reward.slot} color={reward.color} size={40} locked={!st.done} />
        <span className="sm">{st.done ? <>Você ganhou <b>{reward.name}</b>. Está no seu equipamento.</> : <>No fim: <b>{reward.name}</b>.</>}</span>
      </div>
      {!st.started && busy && <p className="note sm" style={{ marginBottom: 10 }}>Você já tem {ACTIVE_SOFT_MAX} missões em andamento. Focar em poucas costuma ajudar; dá para aceitar esta mesmo assim.</p>}
      {!st.started && <button className={`btn full ${busy ? "" : "pri"}`} onClick={() => run(api(`/rpg/quests/${m.id}`, { method: "POST" }), `Missões de ${m.name} aceitas.`)}>{busy ? "Aceitar mesmo assim" : "Aceitar as missões"}</button>}
      <p className="xs dim" style={{ marginTop: 10 }}>Sem prazo. Conta o que você fizer depois de aceitar (leituras contam sempre).</p>
    </>
  );
}

function MentorRow({ m, tag }: { m: Mentor; tag?: string }) {
  const { state, sheet } = useApp();
  const st = questStatus(state, m, state.rpg.quests[m.id]);
  const label = st.done ? "Missões concluídas" : st.started ? `Missão ${st.step + 1} de ${m.quests.length}: ${m.quests[st.step].title}` : m.role;
  return (
    <button className="li" onClick={() => sheet(<MentorSheet id={m.id} />)}>
      <MentorSprite m={m} size={44} />
      <div className="tx"><b>{m.name} {tag && <span className="chip sel xs" style={{ marginLeft: 6, display: "inline-flex", verticalAlign: "middle", padding: "2px 8px" }}>{tag}</span>}</b><span>{label}</span></div>
      {st.done ? <Icon n="check" /> : !st.started ? <span className="chip xs">Novo</span> : null}
    </button>
  );
}

function Mentors() {
  const c = useChar();
  const { regional, training, master } = mentorsFor(c.cls);
  const mine = regional.find(m => m.region === c.cls.region);
  const list = mine ? [mine, ...regional.filter(m => m !== mine)] : regional;
  return (
    <div className="list">
      <MentorRow m={training} tag="Campo de Treino" />
      {master ? <MentorRow m={master} tag={`Mestre de ${CLASS_BY_ID[master.classId!]?.name ?? "classe"}`} />
        : <div className="li" style={{ opacity: 0.7 }}><span className="ic"><Icon n="lock" /></span><div className="tx"><b>Mestre da classe</b><span style={{ whiteSpace: "normal" }}>Aparece quando você escolher sua classe, no nível 10 de Aprendiz.</span></div></div>}
      {list.map(m => <MentorRow key={m.id} m={m} tag={m === mine ? "Seu mentor" : undefined} />)}
    </div>
  );
}

/* ---------- chefes ---------- */
function NewBossSheet() {
  const { run, closeSheet } = useApp();
  const names = useRegionNames();
  const c = useChar();
  const start = (REGION_IDS as readonly string[]).includes(c.cls.region) ? (c.cls.region as RegionId) : "vale";
  const [region, setRegion] = useState<RegionId>(start);
  const [title, setTitle] = useState(BOSS_TEMPLATES[start].title);
  const [steps, setSteps] = useState<string[]>(BOSS_TEMPLATES[start].steps);
  const [busy, setBusy] = useState(false);
  const pickRegion = (r: RegionId) => { setRegion(r); setTitle(BOSS_TEMPLATES[r].title); setSteps(BOSS_TEMPLATES[r].steps); };
  const ok = title.trim() && steps.length >= 3 && steps.every(s => s.trim());
  const save = async () => {
    setBusy(true);
    const done = await run(api("/rpg/bosses", { method: "POST", body: { region, title, steps } }), "Chefe escolhido. Comece pelo primeiro degrau, quando quiser.");
    setBusy(false);
    if (done) closeSheet();
  };
  return (
    <>
      <p className="xs mut">Escolher um chefe</p>
      <h2>Uma situação real sua</h2>
      <p className="mut sm" style={{ margin: "6px 0 14px" }}>Pense numa situação que você evita e gostaria de conseguir viver. Divida em degraus pequenos, do mais fácil ao mais difícil. Você escolhe tudo e pode mudar os textos.</p>
      <div className="chips" role="radiogroup" aria-label="Região">{REGION_IDS.map(r => (
        <button key={r} type="button" role="radio" aria-checked={region === r} className={`chip ${region === r ? "sel" : ""}`} onClick={() => pickRegion(r)}>{names[r] ?? r}</button>
      ))}</div>
      <div className="stack" style={{ marginTop: 14 }}>
        <label className="f">A situação (o chefe)<input value={title} onChange={e => setTitle(e.target.value)} maxLength={160} /></label>
        {steps.map((s, i) => (
          <div key={i} className="row" style={{ alignItems: "flex-end", gap: 8 }}>
            <label className="f" style={{ flex: 1 }}>Degrau {i + 1}<input value={s} onChange={e => setSteps(steps.map((x, k) => k === i ? e.target.value : x))} maxLength={200} /></label>
            {steps.length > 3 && <button type="button" className="btn sm" aria-label={`Tirar degrau ${i + 1}`} onClick={() => setSteps(steps.filter((_, k) => k !== i))}><Icon n="x" /></button>}
          </div>
        ))}
        {steps.length < 5 && <button type="button" className="link sm" onClick={() => setSteps([...steps, ""])}><Icon n="plus" /> Adicionar degrau</button>}
        <button className="btn pri full" disabled={busy || !ok} onClick={save}>{busy ? "Salvando…" : "Escolher este chefe"}</button>
      </div>
    </>
  );
}

export function StepSheet({ boss, index }: { boss: Boss; index: number }) {
  const { reward } = useApp();
  const step = boss.steps[index];
  const [prediction, setPrediction] = useState("");
  const [facts, setFacts] = useState("");
  const [learning, setLearning] = useState("");
  const [safetyDropped, setSafety] = useState(false);
  const [busy, setBusy] = useState(false);
  const last = bossHp(boss) === 1 && !step.doneTs;
  const save = async () => {
    setBusy(true);
    await reward(api(`/rpg/bosses/${boss.id}/steps/${index}`, { method: "POST", body: { prediction, facts, learning, safetyDropped } }), last ? `Chefe vencido: ${boss.title}!` : "Degrau enfrentado.");
    setBusy(false);
  };
  return (
    <>
      <p className="xs mut">{boss.title} · degrau {index + 1}</p>
      <h2>{step.text}</h2>
      <p className="mut sm" style={{ margin: "6px 0 4px" }}>Vale ir com ansiedade. O que conta é tentar e olhar o que aconteceu de verdade. Se o degrau parecer grande demais, tudo bem escolher outro chefe com degraus menores.</p>
      <GearTips context="experiment" />
      <div className="stack" style={{ marginTop: 14 }}>
        <label className="f">O que você previa que ia acontecer?<textarea value={prediction} onChange={e => setPrediction(e.target.value)} maxLength={1000} required /></label>
        <label className="f">O que aconteceu de fato? (opcional)<textarea value={facts} onChange={e => setFacts(e.target.value)} maxLength={2000} /></label>
        <label className="f">O que você aprendeu? (opcional)<textarea value={learning} onChange={e => setLearning(e.target.value)} maxLength={2000} /></label>
        <label className="row sm" style={{ gap: 8, alignItems: "center" }}><input type="checkbox" checked={safetyDropped} onChange={e => setSafety(e.target.checked)} />Deixei de lado um comportamento de segurança</label>
        <button className="btn pri full" disabled={busy || !prediction.trim()} onClick={save}>{busy ? "Salvando…" : "Registrar o degrau"}</button>
        <p className="xs dim">Vira um experimento concluído no Laboratório, com o XP de sempre.</p>
      </div>
    </>
  );
}

function BossSheet({ id }: { id: string }) {
  const { state, sheet, run, closeSheet } = useApp();
  const names = useRegionNames();
  const color = useBossColor();
  const c = useChar();
  const [confirm, setConfirm] = useState(false);
  const b = state.rpg.bosses.find(x => x.id === id);
  if (!b) return <p className="mut">Este chefe não existe mais.</p>;
  const hp = bossHp(b);
  const cur = b.defeatedTs ? -1 : b.steps.findIndex(s => !s.doneTs);
  const loot = ITEMS.filter(i => i.source.k === "boss" && i.source.region === b.region);
  const pedra = DROP_BY_ID.pedra;
  const near = MONSTERS.filter(m => m.regions.includes(b.region)).slice(0, 3);
  const drop = () => run(api(`/rpg/bosses/${b.id}`, { method: "DELETE" }), "Chefe deixado de lado. O que você ganhou fica.").then(ok => ok && closeSheet());
  return (
    <>
      <p className="xs bosstag">Chefe da região · {names[b.region] ?? b.region}</p>
      <div className="row bosshead">
        <span className="stage"><BossSprite color={color(b.region)} size={80} label={`Chefe: ${b.title}`} /></span>
        <h2>{b.title}</h2>
      </div>
      <div className="hpbar" aria-hidden="true">{b.steps.map((s, i) => <i key={i} className={s.doneTs ? "" : "on"} />)}</div>
      <p className="xs mut" style={{ marginTop: 6 }}>{b.defeatedTs ? "Vencido. Você pode enfrentar os degraus de novo quando quiser." : `Faltam ${hp} de ${b.steps.length} degraus. Sem tempo limite.`}</p>

      <h3 style={{ fontSize: 15, margin: "18px 0 8px" }}>Degraus</h3>
      <div className="bosssteps">{b.steps.map((s, i) => i === cur ? (
        <button key={i} className="stepnow" onClick={() => sheet(<StepSheet boss={b} index={i} />)}>
          <span className="row" style={{ alignItems: "flex-start" }}><span className="n">{i + 1}</span><b>{s.text}</b></span>
          <span className="btn pri full">Enfrentar este degrau</span>
        </button>
      ) : (
        <button key={i} className={`li ${s.doneTs ? "done" : ""}`} onClick={() => sheet(<StepSheet boss={b} index={i} />)}>
          <span className="ic"><Icon n={s.doneTs ? "check" : "step"} /></span>
          <div className="tx"><b style={{ whiteSpace: "normal" }}>{s.text}</b><span>{s.doneTs ? "Enfrentado · tentar de novo" : "Mais adiante"}</span></div>
        </button>
      ))}</div>
      <p className="xs dim" style={{ marginTop: 8 }}>Degrau grande demais? Tudo bem escolher outro chefe com degraus menores. Voltar a um degrau já enfrentado também conta.</p>

      {(loot.length > 0 || c.needsBoss) && <div className="card flat bossloot">
        <h3 style={{ fontSize: 15, marginBottom: 8 }}>Ao vencer o chefe</h3>
        {loot.map(i => <div key={i.id} className="row" style={{ alignItems: "center", gap: 10 }}><ItemIcon slot={i.slot} color={i.color} size={32} /><span className="sm">{i.name}{i.sockets ? ` [${i.sockets}]` : ""}</span></div>)}
        {c.needsBoss && <p className="sm" style={{ marginTop: 6 }}><Icon n="spark" /> Libera a segunda classe.</p>}
        {pedra && <p className="xs mut" style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 6 }}><DropIcon shape={pedra.shape} color={pedra.color} size={20} /> Cada degrau enfrentado deixa uma {pedra.name} na mochila.</p>}
      </div>}

      {near.length > 0 && <div style={{ marginTop: 16 }}>
        <h3 style={{ fontSize: 15, marginBottom: 8 }}>Costumam aparecer perto dele</h3>
        <div className="row wrap" style={{ gap: 6 }}>{near.map(m => <span key={m.id} className="chip"><MonsterSprite m={m} size={22} />{m.name}</span>)}</div>
        <button className="btn sm" style={{ marginTop: 10 }} onClick={() => sheet(<ThoughtSheet />)}><Icon n="eye" />Um monstro apareceu? Registrar</button>
      </div>}

      <div style={{ marginTop: 16 }}>{confirm
        ? <div className="row" style={{ gap: 8 }}><button className="btn sm" onClick={drop}>Sim, deixar de lado</button><button className="btn sm" onClick={() => setConfirm(false)}>Manter</button></div>
        : <button className="link xs" onClick={() => setConfirm(true)}>Deixar este chefe de lado</button>}</div>
    </>
  );
}

/** Missões em andamento, no topo: a missão atual de cada mentor, o progresso e o item do fim. */
function ActiveQuests() {
  const { sheet } = useApp();
  const list = useActiveQuests();
  if (!list.length) return null;
  return (
    <section aria-labelledby="ativas-t">
      <div className="row between wrap" style={{ margin: "26px 0 10px", gap: 8 }}>
        <h2 id="ativas-t" className="sec-t" style={{ margin: 0 }}>Missões ativas</h2>
        <span className="chip">{list.length} de {ACTIVE_SOFT_MAX}</span>
      </div>
      <div className="quests">{list.map(({ m, st }) => {
        const q = m.quests[st.step], p = st.progress[st.step], reward = ITEM_BY_ID[m.reward];
        return (
          <button key={m.id} className="quest" onClick={() => sheet(<MentorSheet id={m.id} />)}>
            <span className="face"><MentorSprite m={m} size={44} /></span>
            <span className="tx">
              <span className="xs mut">{m.name} · missão {st.step + 1} de {m.quests.length}</span>
              <b>{q.title}</b>
              <span className="sm mut">{q.text}</span>
              <span className="prog"><Bar pct={(Math.min(p.have, p.need) / p.need) * 100} color="var(--teal)" /><span className="xs mut">{Math.min(p.have, p.need)} / {p.need}</span></span>
              {reward && <span className="xs gold">No fim: {reward.name}</span>}
            </span>
          </button>
        );
      })}</div>
      <p className="xs dim" style={{ marginTop: 8 }}>Focar em até {ACTIVE_SOFT_MAX} costuma pesar menos. Missão parada não expira nem perde progresso.</p>
    </section>
  );
}

/** Prévia da mudança de classe para o Aprendiz: as seis classes e as que combinam com o que você mais pratica. */
function ClassPreview() {
  const { state, content, sheet } = useApp();
  const c = useChar();
  if (c.cls.tier !== 0) return null;
  const pts = skillPoints(state);
  const firsts = CLASSES.filter(x => x.tier === 1);
  const score = (cls: (typeof firsts)[number]) => pts[content.regions.find(r => r.id === cls.region)?.skill ?? "atencao"] ?? 0;
  const top = [...firsts].sort((a, b) => score(b) - score(a)).filter(x => score(x) > 0).slice(0, 2).map(x => x.id);
  return (
    <section className="card classprev" aria-labelledby="classe-t" style={{ marginTop: 26 }}>
      <div className="hd"><h2 id="classe-t" style={{ fontSize: 18 }}>Mudança de classe</h2><span className="chip">Aprendiz Nv {c.job.n} / {ADVANCE_AT[0]}</span></div>
      <Bar pct={Math.min(100, (c.job.n / ADVANCE_AT[0]) * 100)} color="var(--violet)" />
      <p className="sm" style={{ margin: "10px 0 12px" }}>{c.canAdvance ? "Você já pode escolher um caminho." : `No nível ${ADVANCE_AT[0]} de Aprendiz você escolhe um caminho.`} Dá para refazer a escolha uma vez, em até {REPICK_DAYS} dias, sem perder nada.</p>
      <div className="classgrid">{firsts.map(x => (
        <span key={x.id} className={`classmini ${top.includes(x.id) ? "on" : ""}`}><CharacterSprite cls={x} size={36} still /><span><b>{x.name}</b><span className="xs mut">{x.archetype}</span></span></span>
      ))}</div>
      {top.length > 0 && <p className="xs" style={{ marginTop: 10, color: "#c8bdf5" }}>Pelo que você mais pratica, {top.map(id => CLASS_BY_ID[id].name).join(" e ")} combinam mais. É só uma sugestão.</p>}
      {c.canAdvance && <button className="btn pri full" style={{ marginTop: 12 }} onClick={() => sheet(<ClassChoice />)}>Escolher minha classe</button>}
    </section>
  );
}

export function WorldPanel() {
  const { state, sheet } = useApp();
  const names = useRegionNames();
  const bossColor = useBossColor();
  const c = useChar();
  const bosses = state.rpg.bosses;
  return (
    <>
      <TrainingGround />
      <ActiveQuests />
      <h2 className="sec-t" style={{ margin: "26px 0 10px" }}>Mentores</h2>
      <p className="mut sm" style={{ marginBottom: 8 }}>Cada mentor tem três missões curtas, sem prazo, que terminam num item. Comece pelo Campo de Treino.</p>
      <Mentors />
      <div className="row between wrap" style={{ margin: "26px 0 10px", gap: 8 }}>
        <h2 className="sec-t" style={{ margin: 0 }}>Chefes</h2>
        <button className="btn sm" onClick={() => sheet(<NewBossSheet />)}><Icon n="plus" />Escolher um chefe</button>
      </div>
      <p className="mut sm" style={{ marginBottom: 12 }}>Um chefe é uma situação real que você escolhe, dividida em degraus. A vida dele são os degraus que faltam, não o que você sente.{c.needsBoss ? " Vencer um chefe libera a segunda classe." : ""}</p>
      {bosses.length ? <div className="list">{bosses.map(b => (
        <button key={b.id} className="li" onClick={() => sheet(<BossSheet id={b.id} />)}>
          <span className="ic" style={{ width: 44, height: 44 }}><BossSprite color={bossColor(b.region)} size={40} label="" /></span>
          <div className="tx"><b>{b.title}</b><span>{names[b.region] ?? b.region} · {b.defeatedTs ? "vencido" : `${bossHp(b)} de ${b.steps.length} degraus`}</span>
            {!b.defeatedTs && <div style={{ marginTop: 6 }}><Bar pct={(bossHp(b) / b.steps.length) * 100} color="#d9707a" /></div>}</div>
        </button>
      ))}</div> : <p className="sm dim">Nenhum chefe ainda. Quando se sentir pronto, escolha um. Tem sugestões prontas para cada região.</p>}
      <ClassPreview />
    </>
  );
}

