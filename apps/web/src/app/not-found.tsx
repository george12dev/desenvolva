import { Page } from '@/ui/Page';
import { ButtonLink } from '@/ui/Button';

export default function NotFound() {
  return (
    <Page title="Essa página não existe." lead="Pode ter mudado de lugar.">
      <ButtonLink href="/hoje/">Voltar para o Hoje</ButtonLink>
    </Page>
  );
}
