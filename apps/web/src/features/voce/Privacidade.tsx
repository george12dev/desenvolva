'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { signOut } from '@/lib/auth';
import { pendingCount } from '@/lib/queue';
import { Button } from '@/ui/Button';
import { ErrorNotice } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import styles from '../ciclo/ciclo.module.css';

/** Privacidade e dados: baixar tudo, sair e apagar a conta. */
export function PrivacidadeDados() {
  const router = useRouter();
  const [busy, setBusy] = useState<'baixar' | 'sair' | 'apagar' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [sure, setSure] = useState(false);

  async function run(kind: 'baixar' | 'sair' | 'apagar', action: () => Promise<void>) {
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado.');
    } finally {
      setBusy(null);
    }
  }

  const download = () =>
    run('baixar', async () => {
      const data = await api<unknown>('GET', '/v1/me/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'desenvolva-meus-dados.json';
      a.click();
      URL.revokeObjectURL(url);
    });

  const leave = () =>
    run('sair', async () => {
      await signOut();
      router.replace('/entrar/');
    });

  const remove = () =>
    run('apagar', async () => {
      await api<void>('DELETE', '/v1/me', { confirm: 'apagar' });
      await signOut();
      router.replace('/entrar/');
    });

  const waiting = typeof window === 'undefined' ? 0 : pendingCount();

  return (
    <div className={styles.screen}>
      <Link href="/voce/" className={styles.back}>
        <Icon name="voltar" size={20} />
        <span>Você</span>
      </Link>
      <div className={styles.stack}>
        <h1 className={styles.title}>Privacidade e dados</h1>
        <p className={styles.soft}>
          O que você escreve fica guardado só para mostrar sua evolução. Ninguém mais lê, nada vira
          anúncio. <Link href="/privacidade/">Leia como cuidamos dos seus dados</Link>.
        </p>
      </div>

      {error ? <ErrorNotice message={error} /> : null}
      {waiting > 0 ? (
        <p className={styles.small} role="status">
          {waiting === 1
            ? '1 registro está no aparelho esperando a internet.'
            : `${waiting} registros estão no aparelho esperando a internet.`}
        </p>
      ) : null}

      <section aria-labelledby="baixar" className={styles.stack}>
        <h2 id="baixar" className={styles.overline}>
          Seus dados
        </h2>
        <p className={styles.soft}>
          Um arquivo com tudo o que você registrou, para guardar onde quiser.
        </p>
        <div>
          <Button variant="outline" busy={busy === 'baixar'} onClick={() => void download()}>
            Baixar meus dados
          </Button>
        </div>
      </section>

      <section aria-labelledby="conta" className={styles.stack}>
        <h2 id="conta" className={styles.overline}>
          Conta
        </h2>
        <div>
          <Button variant="outline" busy={busy === 'sair'} onClick={() => void leave()}>
            Sair
          </Button>
        </div>
        {confirm ? (
          <div className={styles.note} role="group" aria-labelledby="apagar-titulo">
            <p id="apagar-titulo" className={styles.itemTitle}>
              Apagar conta e todos os dados?
            </p>
            <p className={styles.soft}>
              Some o login, os objetivos, as experiências, os registros e os marcos. Não dá para
              desfazer. Se quiser, baixe seus dados antes.
            </p>
            <label className={styles.check}>
              <input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
              <span>Entendo que não dá para desfazer.</span>
            </label>
            <div className={styles.actions}>
              <Button disabled={!sure} busy={busy === 'apagar'} onClick={() => void remove()}>
                Apagar tudo
              </Button>
              <Button variant="text" onClick={() => setConfirm(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="text" onClick={() => setConfirm(true)}>
            <span className={styles.danger}>Apagar conta e dados</span>
          </Button>
        )}
      </section>
    </div>
  );
}
