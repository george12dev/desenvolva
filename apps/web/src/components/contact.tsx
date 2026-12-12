"use client";
/* "Falar com o responsável": canal da LGPD sem mostrar e-mail. Funciona conectado (Perfil) e sem login (Privacidade).
   A mensagem vai para a API e aparece no admin. Conectado, a resposta vai para o e-mail da conta. */
import { useState, type FormEvent } from "react";
import { CONTACT_TOPICS, type ContactTopic } from "@desenvolva/shared";
import { apiDirect } from "@/lib/api";
import { track } from "@/lib/usage";
import { Icon } from "./ui";

export function ContactForm({ signedIn, email, topic: initial = "dados", onSent }: { signedIn: boolean; email?: string | null; topic?: ContactTopic; onSent?: () => void }) {
  const [topic, setTopic] = useState<ContactTopic>(initial);
  const [message, setMessage] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [website, setWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await apiDirect("/contact", { method: "POST", body: { topic, message, replyTo: signedIn ? "" : replyTo, website } });
      track("contato:enviado");
      setSent(true); onSent?.();
    } catch (x) { setErr(x instanceof Error ? x.message : "Não foi possível enviar. Tente de novo."); }
    setBusy(false);
  };

  if (sent) return (
    <div className="stack" role="status" data-testid="contact-sent">
      <p><Icon n="check" /> <b>Mensagem enviada.</b></p>
      <p className="sm mut">{signedIn ? (email ? `A resposta vai para ${email}.` : "A resposta vem pelo e-mail da sua conta.") : replyTo ? `A resposta vai para ${replyTo}.` : "Você não deixou e-mail, então não temos como responder. Se quiser resposta, envie de novo com um e-mail."} Pedidos sobre seus dados são atendidos em até 15 dias.</p>
    </div>
  );
  return (
    <form className="stack" onSubmit={submit}>
      <label className="f">Assunto
        <select value={topic} onChange={e => setTopic(e.target.value as ContactTopic)}>
          {(Object.entries(CONTACT_TOPICS) as [ContactTopic, string][]).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="f">Mensagem<textarea value={message} onChange={e => setMessage(e.target.value)} required minLength={5} maxLength={4000} placeholder="Escreva do seu jeito. Não precisa colocar dados de saúde aqui." /></label>
      {!signedIn && <label className="f">Seu e-mail para resposta (opcional)<input type="email" value={replyTo} onChange={e => setReplyTo(e.target.value)} maxLength={200} autoComplete="email" /></label>}
      {/* campo-isca: invisível para pessoas, robôs preenchem */}
      <label aria-hidden="true" style={{ position: "absolute", left: -9999, width: 1, height: 1, overflow: "hidden" }}>Site<input type="text" tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} /></label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn pri" type="submit" disabled={busy || message.trim().length < 5} data-busy={busy ? "" : undefined} aria-busy={busy || undefined}><Icon n="arrow" />Enviar</button>
      <p className="xs dim">{signedIn ? "A resposta vai para o e-mail da sua conta." : "Sem e-mail, a mensagem chega, mas não temos como responder."} Este canal não é para emergências: em sofrimento intenso, ligue 188 (CVV) ou 192 (SAMU).</p>
    </form>
  );
}

/** Folha usada no Perfil. */
export function ContactSheet({ email }: { email?: string | null }) {
  return (
    <>
      <h2>Falar com o responsável</h2>
      <p className="mut sm" style={{ margin: "6px 0 14px" }}>Dúvidas, pedidos sobre seus dados, problemas ou sugestões. Quem cuida do DESENVOLVA lê todas as mensagens.</p>
      <ContactForm signedIn email={email} />
    </>
  );
}
