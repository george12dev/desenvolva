import type { ReactNode } from 'react';
import { AppShell } from '@/ui/AppShell';
import { Gate } from '@/features/conta/Gate';

export default function AbasLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <Gate>{children}</Gate>
    </AppShell>
  );
}
