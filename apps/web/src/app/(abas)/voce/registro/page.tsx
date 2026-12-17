import { Suspense } from 'react';
import { Registro } from '@/features/voce/Registro';

export default function RegistroPage() {
  return (
    <Suspense>
      <Registro />
    </Suspense>
  );
}
