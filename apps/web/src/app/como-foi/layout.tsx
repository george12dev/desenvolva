import type { ReactNode } from 'react';
import { Gate } from '@/features/conta/Gate';

/** Tela cheia, sem abas: a pessoa só responde e fecha. */
export default function ComoFoiLayout({ children }: { children: ReactNode }) {
  return <Gate>{children}</Gate>;
}
