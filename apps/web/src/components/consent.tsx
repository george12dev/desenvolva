"use client";
/* Aceite do uso de dados sensíveis (LGPD, art. 11). Aparece uma vez, antes de tudo, e de novo só se o texto mudar
   (CONSENT_VERSION). Sem aceite o app não abre: dá para sair ou excluir a conta na hora. */
import { useState } from "react";
import { CONSENT_VERSION } from "@desenvolva/shared";
import { apiDirect } from "@/lib/api";
import { busy } from "@/lib/busy";
import { signOut } from "@/lib/auth";
import { Icon } from "./ui";

export function ConsentGate({ onDone }: { onDone: () => Promise<void> }) {
  const [ok, setOk] = useState(false);
  const [no, setNo] = useState(false);
  const [err, setErr] = useState("");
  const accept = async () => {
    setErr("");
    try { await busy(apiDirect("/me/consent", { method: "POST", body: { version: CONSENT_VERSION } })); await onDone(); }
    catch (e) { setErr(e instanceof Error ? e.message : "Não foi possível salvar. Tente de novo."); }
  };
  const leave = async () => { await signOut(); location.href = "/entrar/"; };
  const wipe = async () => {
    setErr("");
    try { await busy(apiDirect("/me", { method: "DELETE" })); await leave(); }
    catch (e) { setErr(e instanceof Error ? e.message : "Não foi possível excluir. Tente de novo."); }
  };

  return (
    <main className="auth" id="main"><section className="card stack" style={{ width: "min(560px, 100%)" }} aria-labelledby="consent-t" data-testid="consent">
      <div className="brand"><b><Icon n="compass" /></b>DESENVOLVA</div>
      <h1 id="consent-t" style={{ fontSize: 24 }}>Antes de começar: seus dados</h1>
      <p>Aqui você vai registrar coisas sobre a sua saúde emocional: situações que evita, pensamentos, ansiedade e reflexões. A lei (LGPD) chama isso de <b>dado sensível</b>, e por isso pedimos o seu aceite separado.</p>
      <ul className="stack sm" style={{ paddingLeft: 18, gap: 6 }}>
        <li><b>Para quê:</b> só para o app funcionar para você (mostrar seu progresso, sugerir o próximo passo e mandar os lembretes que você pedir).</li>
        <li><b>Quem vê:</b> só você. Nada é vendido, usado para publicidade ou mostrado a outras pessoas.</li>
        <li><b>Onde fica:</b> no Supabase (servidores em São Paulo) e na Cloudflare, sempre com conexão criptografada.</li>
        <li><b>Você manda:</b> pode baixar tudo ou excluir a conta a qualquer momento em Perfil. Excluir também retira este aceite.</li>
      </ul>
      <p className="sm mut">O DESENVOLVA é prática e reflexão: não substitui terapia, não faz diagnóstico e não promete cura.</p>
      <a className="link sm" style={{ alignSelf: "flex-start" }} href="/privacidade/" target="_blank" rel="noopener">Ler a Política de privacidade completa</a>
      {!no ? <>
        <label className="check"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} /><span>Entendo que vou registrar informações sobre minha saúde emocional e concordo com o uso delas como descrito acima e na Política de privacidade.</span></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn pri full" disabled={!ok} onClick={accept}><Icon n="check" />Concordo e quero começar</button>
        <button className="link sm" style={{ alignSelf: "flex-start" }} onClick={() => setNo(true)}>Não concordo</button>
      </> : <>
        <p className="note">Tudo bem. Sem esse aceite o app não pode guardar seus registros, então não dá para usar. Você pode sair e voltar quando quiser, ou excluir a conta agora.</p>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="row wrap">
          <button className="btn" onClick={() => setNo(false)}>Voltar</button>
          <button className="btn" onClick={leave}><Icon n="logout" />Sair</button>
          <button className="btn" style={{ borderColor: "#e08a8a55", color: "#f0b4b4" }} onClick={wipe}><Icon n="trash" />Excluir minha conta</button>
        </div>
      </>}
    </section></main>
  );
}
