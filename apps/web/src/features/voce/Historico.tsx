'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import type { Experiment, HistoryPage } from '@desenvolva/core';
import { api } from '@/lib/api';
import { Button } from '@/ui/Button';
import { ErrorNotice, Skeleton } from '@/ui/Feedback';
import { Icon } from '@/ui/icons';
import styles from '../ciclo/ciclo.module.css';

export const STATUS_LABEL: Record<Experiment['status'], string> = {
  planejada: 'Combinado',
  fiz: 'Fiz',
  'fiz-parte': 'Fiz uma parte',
  'nao-rolou': 'Não rolou',
};

export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' }).format(new Date(iso));

const path = (search: string, before?: string) => {
  const q = new URLSearchParams();
  if (search.trim()) q.set('busca', search.trim());
  if (before) q.set('antes', before);
  const s = q.toString();
  return `/v1/experiments${s ? `?${s}` : ''}`;
};

/** Histórico completo, mais recente primeiro, com busca por texto. */
export function Historico() {
  const searchId = useId();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<Experiment[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Espera a pessoa parar de digitar antes de buscar.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let alive = true;
    api<HistoryPage>('GET', path(query)).then(
      (page) => {
        if (!alive) return;
        setItems(page.items);
        setNext(page.nextCursor);
        setError(null);
      },
      (err: unknown) => alive && setError(err instanceof Error ? err.message : 'Erro.'),
    );
    return () => {
      alive = false;
    };
  }, [query]);

  async function more() {
    if (!next) return;
    setBusy(true);
    try {
      const page = await api<HistoryPage>('GET', path(query, next));
      setItems((cur) => [...(cur ?? []), ...page.items]);
      setNext(page.nextCursor);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.screen}>
      <Link href="/voce/" className={styles.back}>
        <Icon name="voltar" size={20} />
        <span>Você</span>
      </Link>
      <h1 className={styles.title}>Histórico</h1>
      <div className={styles.field}>
        <label htmlFor={searchId} className={styles.label}>
          Buscar nos seus registros
        </label>
        <input
          id={searchId}
          type="search"
          className={styles.input}
          value={search}
          maxLength={100}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error ? <ErrorNotice message={error} /> : null}
      {items === null && !error ? <Skeleton lines={4} /> : null}
      {items?.length === 0 ? (
        <p className={styles.soft}>
          {query ? 'Nada encontrado com essa busca.' : 'Ainda não há registros.'}
        </p>
      ) : null}
      {items?.length ? (
        <ul className={styles.list}>
          {items.map((e) => (
            <li key={e.id}>
              <Link href={`/voce/registro/?id=${e.id}`} className={styles.item}>
                <span className={styles.itemText}>
                  <span className={styles.itemTitle}>{e.title}</span>
                  <span className={styles.small}>
                    {STATUS_LABEL[e.status]} · {shortDate(e.outcomeAt ?? e.createdAt)}
                  </span>
                </span>
                <span className={styles.chev}>
                  <Icon name="seta" size={20} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {next ? (
        <Button variant="outline" busy={busy} onClick={() => void more()}>
          Ver mais
        </Button>
      ) : null}
    </div>
  );
}
