import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { entrarPronto } from './helpers';

async function semProblemasGraves(page: Page) {
  const result = await new AxeBuilder({ page }).analyze();
  const graves = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => v.id)).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await entrarPronto(page);
});

test('Hoje sugere uma experiência e "Escolher outra" troca a sugestão', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1, name: 'Para hoje' })).toBeVisible();
  const card = page.getByRole('article');
  const primeira = await card.getByRole('heading', { level: 3 }).textContent();
  await card.getByRole('button', { name: 'Escolher outra' }).click();
  await expect(card.getByRole('heading', { level: 3 })).not.toHaveText(primeira ?? '');
  await semProblemasGraves(page);
});

test('ciclo completo: Vou tentar, Como foi, Pronto e 1 vivida', async ({ page }) => {
  const card = page.getByRole('article');
  const titulo = (await card.getByRole('heading', { level: 3 }).textContent()) ?? '';
  await card.getByRole('button', { name: 'Vou tentar' }).click();

  await expect(page.getByRole('heading', { level: 1 })).toContainText('Combinado para hoje');
  await page.getByRole('link', { name: 'Contar como foi' }).click();

  await expect(page).toHaveURL(/\/como-foi\/\?id=/);
  await expect(page.getByText(titulo)).toBeVisible();
  const salvar = page.getByRole('button', { name: 'Salvar' });
  await expect(salvar).toBeDisabled();
  await page.getByText('Fiz', { exact: true }).click();
  await page.getByLabel('O que você leva disso?').fill('Ninguém reparou tanto quanto eu achei.');
  await semProblemasGraves(page);
  await salvar.click();

  await expect(page.getByRole('heading', { name: 'Pronto, isso já conta.' })).toBeVisible();
  await expect(page.getByText('Próximo passo, se quiser')).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao Hoje' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Para hoje' })).toBeVisible();
  await expect(page.getByText('1 experiência vivida até aqui')).toBeVisible();
});

test('"Não rolou hoje" não perde nada: tentar outro dia mantém o combinado', async ({ page }) => {
  await page.getByRole('article').getByRole('button', { name: 'Vou tentar' }).click();
  await page.getByRole('link', { name: 'Contar como foi' }).click();
  await page.getByText('Não rolou hoje').click();
  await expect(page.getByText('Tudo bem. Nada se perde.')).toBeVisible();
  await page.getByRole('link', { name: 'Tentar outro dia' }).click();
  await expect(page.getByRole('link', { name: 'Contar como foi' })).toBeVisible();
});

test('escolher pela lista, com o "antes" opcional', async ({ page }) => {
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Experiências' })
    .click();
  await semProblemasGraves(page);
  await page.getByRole('link', { name: /Dançar um pouco/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dançar um pouco' })).toBeVisible();
  await page.getByRole('button', { name: /Antes, se quiser/ }).click();
  await page.getByLabel('O que você acha que vai acontecer?').fill('Vão rir de mim.');
  await semProblemasGraves(page);
  await page.getByRole('button', { name: 'Vou tentar' }).click();
  await expect(page).toHaveURL(/\/hoje\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Combinado para hoje: dançar um pouco.',
  );
});

test('criar a própria experiência', async ({ page }) => {
  await page.goto('/experiencias/nova/');
  const tentar = page.getByRole('button', { name: 'Vou tentar' });
  await expect(tentar).toBeDisabled();
  await page.getByLabel('O que você vai tentar?').fill('Ir à aula de teatro');
  await page.getByRole('button', { name: 'Liberdade para ser você' }).click();
  await semProblemasGraves(page);
  await tentar.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Combinado para hoje: ir à aula de teatro.',
  );
});
