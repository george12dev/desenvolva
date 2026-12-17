'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** A entrada do app é o Hoje. */
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/hoje/');
  }, [router]);
  return null;
}
