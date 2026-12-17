"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { focusOptions, placeOptions, type PriorityId, type XpType } from "@desenvolva/shared";
import { api, flushQueue } from "@/lib/api";
import { busy } from "@/lib/busy";
import { LOCAL_MODE, signOut } from "@/lib/auth";
import { useApp } from "@/components/app-context";
import { Shell } from "@/components/shell";
import { Confirm, ImportSheet } from "@/components/sheets";
import { DIFF, Icon, PageHead } from "@/components/ui";
import { RemindersCard } from "@/components/reminders";
import { DiarySheet } from "@/components/diary";
import { monsterAskOn, setMonsterAsk } from "@/lib/monster-ask";
import { useGameMode } from "@/lib/game-mode";
import { ContactSheet } from "@/components/contact";
import { useMyPlaces } from "@/lib/places";
import { useFocus } from "@/components/focus";

function Profile() {
  const { state, content, savePrefs, sheet, closeSheet, toast, startTour, accountName } = useApp();
  const router = useRouter();
  const p = state.profile;
  const [name, setName] = useState(p.name);
  const [xp, setXp] = useState<Record<string, number>>({ ...p.xpConfig });
  const [ask, setAsk] = useState(monsterAskOn);
  const [game, setGame] = useGameMode();
  const [focusOn, setFocusOn] = useFocus();
  const [places, setPlaces] = useMyPlaces();
  const togglePlace = (id: string) => setPlaces(places.includes(id) ? places.filter(x => x !== id) : [...places, id]);

  const exportJson = async () => {
    try {
      const data = await busy(api("/export"));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      a.download = `desenvolva-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { toast(e instanceof Error ? e.message : "Não foi possível exportar.", "x"); }
  };
  const wipe = () => sheet(<Confirm title="Excluir conta e dados?" yes="Excluir tudo"
    text="Todos os registros, XP, experimentos, diário e leituras serão apagados do servidor, junto com seu login. Não dá para desfazer. Se quiser, exporte antes."
    extra={<button className="btn" onClick={exportJson}><Icon n="down" />Exportar antes</button>}
    onYes={async () => { try { await busy(api("/me", { method: "DELETE" })); closeSheet(); await signOut(); router.replace("/entrar/"); } catch (e) { toast(e instanceof Error ? e.message : "Erro ao excluir.", "x"); } }} />);
  const togglePrio = (id: PriorityId) => savePrefs({ priorities: p.priorities.includes(id) ? p.priorities.filter(x => x !== id) : [...p.priorities, id] });
  const saveName = async (e: FormEvent) => { e.preventDefault(); await savePrefs({ name: name.trim() }); toast("Ajustes salvos."); };
  const saveXp = async (e: FormEvent) => { e.preventDefault(); const cfg = Object.fromEntries(Object.entries(xp).map(([k, v]) => [k, Math.max(0, Math.min(200, Math.round(v) || 0))])) as Record<XpType, number>; await savePrefs({ xpConfig: cfg }); toast("Valores de XP salvos."); };

  return (
    <>
      <PageHead title="Perfil e ajustes" sub="Personalize a jornada e cuide dos seus dados." />
      <h2 className="sr-only">Ajustes</h2>
      <div className="grid2" style={{ alignItems: "start" }}>
        <div className="card stack">
          <form className="row" style={{ alignItems: "flex-end" }} onSubmit={saveName}>
            <label className="f" style={{ flex: 1 }}>Como quer ser chamado<input type="text" value={name} onChange={e => setName(e.target.value)} placeholder={accountName || undefined} maxLength={40} autoComplete="off" /></label>
            <button className="btn" type="submit">Salvar</button>
          </form>
          {p.email && <p className="xs mut">Conta: {p.email}</p>}
          <div><p className="sm mut" style={{ marginBottom: 8 }}>Áreas em destaque (quantas quiser)</p>
            <div className="chips">{focusOptions(content.skills).map(s => <button key={s.id} type="button" className={`chip ${p.priorities.includes(s.id) ? "sel" : ""}`} onClick={() => togglePrio(s.id)} aria-pressed={p.priorities.includes(s.id)}><span className="dot" style={{ background: s.color }} />{s.short}</button>)}</div>
            <p className="xs dim" style={{ marginTop: 6 }}>Você pode praticar todas as áreas, sempre. Marcar só dá um empurrão nas sugestões.</p></div>
          <div id="lugares" data-testid="my-places"><p className="sm mut" style={{ marginBottom: 8 }}>Seus lugares (opcional)</p>
            <div className="chips">{placeOptions(content).map(x => <button key={x.id} type="button" className={`chip ${places.includes(x.id) ? "sel" : ""}`} onClick={() => togglePlace(x.id)} aria-pressed={places.includes(x.id)}>{x.name}</button>)}</div>
            <p className="xs dim" style={{ marginTop: 6 }}>Marque os lugares que pesam para você. A escada de desafios mostra primeiro os desafios deles. Não esconde nada. Só neste aparelho.</p></div>
          <div><p className="sm mut" style={{ marginBottom: 8 }}>Frequência desejada (dias por semana)</p>
            <div className="chips">{[1, 2, 3, 4, 5, 6, 7].map(n => <button key={n} type="button" className={`chip ${p.frequency === n ? "sel" : ""}`} onClick={() => savePrefs({ frequency: n })}>{n}</button>)}</div>
            <p className="xs dim" style={{ marginTop: 6 }}>Só ajusta quantas sugestões aparecem. Não vira cobrança.</p></div>
          <div><p className="sm mut" style={{ marginBottom: 8 }}>Dificuldade das sugestões</p>
            <div className="chips">{[1, 2, 3].map(n => <button key={n} type="button" className={`chip ${p.difficulty === n ? "sel" : ""}`} onClick={() => savePrefs({ difficulty: n })}>{DIFF[n]}</button>)}</div></div>
          <div className="row between" style={{ gap: 12 }} data-testid="focus-switch">
            <div><p className="sm">Meu foco: autoestima e confiança</p><p className="xs dim">O Hoje sugere tarefas de autoestima, coragem, experimentos, estoicismo e pausas. O olhar fica na trilha e no Kit, quando você escolher. Nada é apagado: o resto continua em Praticar. Só neste aparelho.</p></div>
            <button type="button" role="switch" aria-checked={focusOn} className={`switch ${focusOn ? "on" : ""}`} onClick={() => setFocusOn(!focusOn)} aria-label="Meu foco"><i /></button>
          </div>
          <div className="row between" style={{ gap: 12 }}>
            <div><p className="sm">RPG discreto</p><p className="xs dim">Esconde classe, níveis de RPG e personagem. A prática e o XP continuam iguais.</p></div>
            <button type="button" role="switch" aria-checked={p.rpgHidden} className={`switch ${p.rpgHidden ? "on" : ""}`} onClick={() => savePrefs({ rpgHidden: !p.rpgHidden })} aria-label="RPG discreto"><i /></button>
          </div>
          {!p.rpgHidden && <div className="row between" style={{ gap: 12 }}>
            <div><p className="sm">Modo jogo</p><p className="xs dim">O Mapa vira um mundo aberto: você anda com seu personagem até os NPCs, monstrinhos e chefes. O XP não muda. Só neste aparelho.</p></div>
            <button type="button" role="switch" aria-checked={game} className={`switch ${game ? "on" : ""}`} onClick={() => setGame(!game)} aria-label="Modo jogo"><i /></button>
          </div>}
          {!p.rpgHidden && <div className="row between" style={{ gap: 12 }}>
            <div><p className="sm">Perguntar sobre monstrinhos ao concluir</p><p className="xs dim">Depois de uma tarefa, pausa ou experimento, pergunta se algum padrão de pensamento apareceu. Só neste aparelho.</p></div>
            <button type="button" role="switch" aria-checked={ask} className={`switch ${ask ? "on" : ""}`} onClick={() => { setMonsterAsk(!ask); setAsk(!ask); }} aria-label="Perguntar sobre monstrinhos ao concluir"><i /></button>
          </div>}
          <div className="row wrap"><button className="btn blue" onClick={startTour}><Icon n="help" />Rever o tour</button><button className="btn ghost" onClick={async () => { await busy(flushQueue().catch(() => null)); await signOut(); router.replace("/entrar/"); }}><Icon n="logout" />Sair</button></div>
        </div>
        {/* valores de XP: só para quem administra (mudar o próprio XP tiraria o sentido do número) */}
        {p.isAdmin && <details className="card xpcfg"><summary className="sm">Administração: valores de XP</summary>
        <form className="stack" style={{ marginTop: 12 }} onSubmit={saveXp}>
          <p className="xs dim">Quanto XP cada tipo de prática vale. Não precisa mexer: os valores padrão já funcionam.</p>
          {(Object.entries(content.xpTypes) as [XpType, { label: string }][]).map(([k, v]) => (
            <label key={k} className="f" style={{ gridTemplateColumns: "minmax(0,1fr) 90px", alignItems: "center" }}>{v.label}<input type="number" min={0} max={200} value={xp[k] ?? content.xpTypes[k].xp} onChange={e => setXp({ ...xp, [k]: +e.target.value })} /></label>
          ))}
          <button className="btn" type="submit">Salvar valores</button>
          <p className="xs dim">Novos valores valem para as próximas atividades. O histórico fica como está.</p>
        </form></details>}
      </div>
      <h2 className="sec-t">Lembretes</h2>
      <RemindersCard />
      <h2 className="sec-t">Seus dados</h2>
      <div className="card stack">
        <p className="sm mut">Seus registros ficam no servidor do DESENVOLVA, protegidos por login. Nada é compartilhado com terceiros nem usado para publicidade.{LOCAL_MODE && " No modo local, ficam só nesta máquina."}</p>
        {p.consentAt ? <p className="xs mut" data-testid="consent-info">Você aceitou o uso de dados sensíveis em {new Date(p.consentAt).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" })}. Para retirar o aceite, exclua a conta.</p> : null}
        <div className="row wrap"><button className="btn" onClick={() => sheet(<DiarySheet />)}><Icon n="down" />Baixar meu diário (PDF)</button><button className="btn" onClick={exportJson}><Icon n="down" />Exportar JSON</button>
          {p.isAdmin && <button className="btn" onClick={() => sheet(<ImportSheet />)}><Icon n="upload" />Importar da versão anterior</button>}
          <button className="btn" onClick={() => sheet(<ContactSheet email={p.email} />)}><Icon n="help" />Falar com o responsável</button></div>
        <div className="row wrap between"><p className="sm mut" style={{ flex: 1, minWidth: 220 }}>Excluir sua conta e todos os registros.</p><button className="btn sm" style={{ borderColor: "#e08a8a55", color: "#f0b4b4" }} onClick={wipe}><Icon n="trash" />Excluir conta</button></div>
      </div>
      <h2 className="sec-t">Apoio profissional</h2>
      <div className="card"><div className="row" style={{ alignItems: "flex-start" }}><span className="gold" style={{ flex: "none", lineHeight: 0 }}><Icon n="lifebuoy" /></span><div className="stack" style={{ gap: 8 }}>
        <p className="sm">O DESENVOLVA é uma ferramenta de prática e reflexão. Ele não substitui psicoterapia, não faz diagnóstico e não promete cura.</p>
        <p className="sm mut">Procure um psicólogo ou psiquiatra se a ansiedade estiver limitando muito sua vida, se surgirem pensamentos de se machucar, ou se você sentir que precisa de mais apoio. Terapia cognitivo-comportamental é uma abordagem com boa base de evidências para ansiedade social.</p>
        <p className="sm mut">No Brasil, o CVV atende 24 horas pelo telefone <b style={{ color: "var(--ink)" }}>188</b> (ligação gratuita) e em <a href="https://cvv.org.br" target="_blank" rel="noopener noreferrer">cvv.org.br</a>. Em emergências, ligue <b style={{ color: "var(--ink)" }}>192</b> (SAMU).</p>
      </div></div></div>
      <p className="xs dim" style={{ margin: "20px 0" }}>DESENVOLVA · Uma jornada para viver com mais liberdade.</p>
    </>
  );
}
export default function Page() { return <Shell><Profile /></Shell>; }
