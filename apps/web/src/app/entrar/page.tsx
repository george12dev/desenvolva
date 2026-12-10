"use client";
/* Login: Google ou e-mail e senha (sem link mágico). Inclui cadastro e redefinição de senha. */
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LOCAL_MODE, onAuthChange, supabase } from "@/lib/auth";
import { Icon } from "@/components/ui";

type Mode = "entrar" | "criar" | "esqueci" | "nova";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("entrar");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (LOCAL_MODE) return;
    const sb = supabase()!;
    const { data } = sb.auth.onAuthStateChange(e => { if (e === "PASSWORD_RECOVERY") setMode("nova"); });
    const off = onAuthChange(s => { if (s && !location.hash.includes("type=recovery") && mode !== "nova") router.replace("/"); });
    return () => { data.subscription.unsubscribe(); off(); };
  }, [router, mode]);

  const google = async () => {
    setErr(null);
    const { error } = await supabase()!.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } });
    if (error) setErr(traduz(error.message));
  };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setErr(null); setMsg(null); setBusy(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") || "").trim(), password = String(f.get("password") || "");
    const sb = supabase()!;
    try {
      if (mode === "entrar") { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; router.replace("/"); }
      if (mode === "criar") {
        const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + "/" } });
        if (error) throw error;
        if (data.session) router.replace("/"); else setMsg("Conta criada. Confirme pelo e-mail que enviamos e depois entre com sua senha.");
      }
      if (mode === "esqueci") { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/entrar/" }); if (error) throw error; setMsg("Se o e-mail existir, enviamos um link para criar uma nova senha."); }
      if (mode === "nova") { const { error } = await sb.auth.updateUser({ password }); if (error) throw error; setMsg("Senha atualizada."); router.replace("/"); }
    } catch (x) { setErr(traduz(x instanceof Error ? x.message : String(x))); }
    setBusy(false);
  };

  if (LOCAL_MODE) return (
    <div className="auth"><div className="card stack">
      <div className="brand"><b><Icon n="compass" /></b>DESENVOLVA</div>
      <h1 style={{ fontSize: 26 }}>Modo local</h1>
      <p className="mut sm">O Supabase não está configurado (NEXT_PUBLIC_SUPABASE_URL vazio). Você entra com um usuário de desenvolvimento, e a API precisa estar rodando com <code>pnpm dev:local</code>.</p>
      <button className="btn pri" onClick={() => { localStorage.setItem("desenvolva.dev", "1"); location.href = "/"; }}>Entrar no modo local</button>
    </div></div>
  );

  const titles: Record<Mode, string> = { entrar: "Entrar", criar: "Criar conta", esqueci: "Recuperar senha", nova: "Nova senha" };
  return (
    <div className="auth"><div className="card stack">
      <div className="brand"><b><Icon n="compass" /></b>DESENVOLVA</div>
      <div><h1 style={{ fontSize: 26 }}>{titles[mode]}</h1><p className="mut sm" style={{ marginTop: 6 }}>Uma jornada para viver com mais liberdade.</p></div>
      {(mode === "entrar" || mode === "criar") && <>
        <button className="btn full" onClick={google}><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.3-.4-3.5z"/></svg>Continuar com Google</button>
        <div className="divider">ou com e-mail</div>
      </>}
      <form className="stack" onSubmit={submit}>
        {mode !== "nova" && <label className="f">E-mail<input type="email" name="email" required autoComplete="email" /></label>}
        {mode !== "esqueci" && <label className="f">{mode === "nova" ? "Nova senha" : "Senha"}<input type="password" name="password" required minLength={8} autoComplete={mode === "entrar" ? "current-password" : "new-password"} /></label>}
        {err && <p className="err" role="alert">{err}</p>}
        {msg && <p className="note">{msg}</p>}
        <button className="btn pri full" type="submit" disabled={busy}>{mode === "entrar" ? "Entrar" : mode === "criar" ? "Criar conta" : mode === "esqueci" ? "Enviar link" : "Salvar senha"}</button>
      </form>
      <div className="row wrap between sm">
        {mode === "entrar" ? <><button className="link" onClick={() => setMode("criar")}>Criar conta</button><button className="link" onClick={() => setMode("esqueci")}>Esqueci a senha</button></>
          : <button className="link" onClick={() => setMode("entrar")}>Já tenho conta</button>}
      </div>
      <p className="xs dim">Seus registros são privados. Este app não substitui acompanhamento profissional.</p>
    </div></div>
  );
}

function traduz(m: string) {
  if (/invalid login/i.test(m)) return "E-mail ou senha incorretos.";
  if (/already registered/i.test(m)) return "Este e-mail já tem conta. Tente entrar.";
  if (/email not confirmed/i.test(m)) return "Confirme seu e-mail antes de entrar.";
  if (/password should be/i.test(m)) return "A senha precisa ter pelo menos 8 caracteres.";
  if (/rate limit/i.test(m)) return "Muitas tentativas. Espere um pouco e tente de novo.";
  return m;
}
