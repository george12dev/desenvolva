import { Page, EmptyState } from '@/ui/Page';
import { ButtonLink } from '@/ui/Button';

export default function Voce() {
  return (
    <Page title="O que você já viveu">
      <EmptyState
        title="Aqui vai aparecer o que você viver."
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
