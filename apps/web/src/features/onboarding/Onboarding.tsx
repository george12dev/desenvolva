'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CONSENT_VERSION, type MeResponse } from '@desenvolva/core';
import { GOALS } from '@desenvolva/content';
import { api } from '@/lib/api';
import { routeFor, useMe } from '@/lib/useMe';
import { Button } from '@/ui/Button';
import { Choice } from '@/ui/Choice';
import { ErrorNotice, Progress, Skeleton } from '@/ui/Feedback';
import styles from './Onboarding.module.css';

type Step = 1 | 2 | 3;

export function Onboarding() {
  const router = useRouter();
  const { state } = useMe();
  const done = state.status === 'ready' && routeFor(state) === null;

  // Quem não entrou vai para Entrar; quem já terminou vai para o Hoje.
  useEffect(() => {
    if (state.status === 'signed-out') router.replace('/entrar/');
    else if (done) router.replace('/hoje/');
  }, [state.status, done, router]);

  if (state.status === 'error') {
    return (
      <main className={styles.screen}>
        <ErrorNotice message={state.message} />
      </main>
    );
  }
  if (state.status !== 'ready' || done) {
    return (
      <main className={styles.screen}>
        <Skeleton lines={4} />
      </main>
    );
  }
  return <Steps me={state.me} />;
}

/** Retoma de onde a pessoa parou. */
function Steps({ me }: { me: MeResponse }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(me.needsConsent ? 1 : me.goals.length ? 3 : 2);
  const [accepted, setAccepted] = useState(false);
  const [picked, setPicked] = useState<string[]>(me.goals);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
    } finally {
      setBusy(false);
    }
  }

  const toggle = (key: string) =>
    setPicked((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));

  return (
    <main className={styles.screen}>
      <Progress step={step} total={3} />

      {step === 1 ? (
        <>
          <h1 className={styles.title}>Menos preocupação. Mais vida.</h1>
          <ul className={styles.points}>
            <li>O Desenvolva sugere pequenas experiências para você viver fora do app.</li>
            <li>Depois, você conta como foi em um toque e vê o que já mudou.</li>
            <li>Não precisa se sentir seguro para começar. Nem para continuar.</li>
          </ul>
          <p className={styles.lead}>
            Não é terapia e não substitui ajuda profissional. Se precisar agora, ligue para o CVV no
            188.
          </p>
          <label className={styles.consent}>
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            <span>
              Tenho 18 anos ou mais e aceito que o Desenvolva guarde o que eu registrar, só para me
              mostrar minha evolução. Posso apagar tudo quando quiser.{' '}
              <Link href="/privacidade/">Como cuidamos dos seus dados</Link>
            </span>
          </label>
        </>
      ) : null}

      {step === 2 ? (
        <>
          <div>
            <h1 className={styles.title}>O que você quer desenvolver?</h1>
            <p className={styles.lead}>
              Escolha quantos quiser. O Hoje vai alternando entre eles, e dá para mudar quando
              quiser.
            </p>
          </div>
          <ul className={styles.list} aria-label="Objetivos">
            {GOALS.map((g) => (
              <li key={g.key}>
                <Choice pressed={picked.includes(g.key)} onToggle={() => toggle(g.key)}>
                  {g.label}
                </Choice>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {step === 3 ? (
        <>
          <h1 className={styles.title}>Tudo pronto.</h1>
          <p className={styles.lead}>
            No Hoje você vai ver uma sugestão por vez, ligada ao que escolheu. Tente quando der.
            &quot;Não rolou hoje&quot; também é uma resposta.
          </p>
        </>
      ) : null}

      {error ? <ErrorNotice message={error} /> : null}

      <div className={styles.footer}>
        {step === 1 ? (
          <Button
            block
            busy={busy}
            disabled={!accepted}
            onClick={() =>
              void run(async () => {
                await api<MeResponse>('PUT', '/v1/me/consent', { version: CONSENT_VERSION });
                setStep(2);
              })
            }
          >
            Continuar
          </Button>
        ) : null}
        {step === 2 ? (
          <>
            <Button
              block
              busy={busy}
              disabled={picked.length === 0}
              onClick={() =>
                void run(async () => {
                  await api<MeResponse>('PUT', '/v1/me/goals', { goals: picked });
                  setStep(3);
                })
              }
            >
              Continuar
            </Button>
            <p className={styles.hint}>
              {picked.length === 0 ? 'Escolha pelo menos um.' : `${picked.length} escolhido(s)`}
            </p>
          </>
        ) : null}
        {step === 3 ? (
          <Button
            block
            busy={busy}
            onClick={() =>
              void run(async () => {
                await api<MeResponse>('POST', '/v1/me/onboarding');
                router.replace('/hoje/');
              })
            }
          >
            Começar
          </Button>
        ) : null}
      </div>
    </main>
  );
}
