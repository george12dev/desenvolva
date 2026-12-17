'use client';

import { useId, useState } from 'react';
import { LIMITS } from '@desenvolva/core';
import { Icon } from '@/ui/icons';
import styles from './ciclo.module.css';

export interface AntesValue {
  prediction: string;
  protection: string;
}

/** "Antes, se quiser": previsão e proteção, fechado por padrão e sempre opcional. */
export function Antes({
  value,
  onChange,
}: {
  value: AntesValue;
  onChange: (v: AntesValue) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={styles.fold}>
      <button
        type="button"
        className={styles.foldButton}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>
          Antes, se quiser <span className={styles.soft}>· opcional</span>
        </span>
        <Icon size={20} name={open ? 'recolher' : 'abrir'} />
      </button>
      <div id={id} hidden={!open} className={styles.foldBody}>
        <TextField
          label="O que você acha que vai acontecer?"
          placeholder="Ex.: vão perceber que estou sem graça"
          max={LIMITS.before}
          value={value.prediction}
          onChange={(prediction) => onChange({ ...value, prediction })}
        />
        <TextField
          label="O que costuma fazer para se proteger?"
          placeholder="Ex.: olhar o celular, fingir pressa"
          max={LIMITS.before}
          value={value.protection}
          onChange={(protection) => onChange({ ...value, protection })}
        />
      </div>
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  max,
  placeholder,
  rows = 2,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  max: number;
  placeholder?: string;
  rows?: number;
}) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        maxLength={max}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={styles.textarea}
      />
    </div>
  );
}
