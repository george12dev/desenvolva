import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EXPERIENCES, findExperience } from '@desenvolva/content';
import { Detalhe } from '@/features/experiencias/Detalhe';

export const dynamicParams = false;

export function generateStaticParams() {
  return EXPERIENCES.map((e) => ({ key: e.key }));
}

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const exp = findExperience((await params).key);
  return { title: exp ? `${exp.title} · Desenvolva` : 'Desenvolva' };
}

export default async function ExperienciaPage({ params }: Props) {
  const { key } = await params;
  if (!findExperience(key)) notFound();
  return <Detalhe experienceKey={key} />;
}
