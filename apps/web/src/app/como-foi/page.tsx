import { Suspense } from 'react';
import { ComoFoi } from '@/features/como-foi/ComoFoi';

export default function ComoFoiPage() {
  return (
    <main id="conteudo">
      <Suspense>
        <ComoFoi />
      </Suspense>
    </main>
  );
}
