import { Page, EmptyState } from '@/ui/Page';
import { ButtonLink } from '@/ui/Button';

export default function Hoje() {
  return (
    <Page title="Hoje">
      <EmptyState
        title="Sua primeira experiência vai aparecer aqui."
        text="Comece por algo leve. Um minuto já conta."
        action={
          <ButtonLink href="/experiencias/" variant="outline">
            Ver experiências
          </ButtonLink>
        }
      />
    </Page>
  );
}
