import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MOMENTS, findMoment } from '@desenvolva/content';
import { Ferramenta } from '@/features/apoio/Ferramenta';

export const dynamicParams = false;

export function generateStaticParams() {
  return MOMENTS.map((m) => ({ key: m.key }));
}

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = findMoment((await params).key);
  return { title: m ? `${m.label} · Desenvolva` : 'Desenvolva' };
}

export default async function MomentoPage({ params }: Props) {
  const { key } = await params;
  if (!findMoment(key)) notFound();
  return <Ferramenta momentKey={key} />;
}
