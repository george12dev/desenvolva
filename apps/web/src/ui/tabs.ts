import type { IconName } from './icons';

export const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: '/hoje/', label: 'Hoje', icon: 'hoje' },
  { href: '/experiencias/', label: 'Experiências', icon: 'experiencias' },
  { href: '/apoio/', label: 'Apoio', icon: 'apoio' },
  { href: '/voce/', label: 'Você', icon: 'voce' },
];

export function isActive(pathname: string, href: string) {
  const norm = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return norm === href || norm.startsWith(href);
}
