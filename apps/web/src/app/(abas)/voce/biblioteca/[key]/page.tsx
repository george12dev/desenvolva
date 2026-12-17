import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { READINGS, findReading } from '@desenvolva/content';
import { Leitura } from '@/features/apoio/Leitura';

export const dynamicParams = false;

export function generateStaticParams() {
  return READINGS.map((r) => ({ key: r.key }));
}

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = findReading((await params).key);
  return { title: r ? `${r.title} · Desenvolva` : 'Desenvolva' };
}

export default async function LeituraPage({ params }: Props) {
  const { key } = await params;
  if (!findReading(key)) notFound();
  return <Leitura readingKey={key} />;
}
