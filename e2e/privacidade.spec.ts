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

test('baixar meus dados gera um arquivo JSON', async ({ page }) => {
  await page.goto('/voce/');
  await page.getByRole('link', { name: 'Privacidade e dados' }).click();
  await semProblemasGraves(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar meus dados' }).click();
  expect((await download).suggestedFilename()).toBe('desenvolva-meus-dados.json');
});

test('sair volta para Entrar', async ({ page }) => {
  await page.goto('/voce/privacidade/');
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/entrar\/$/);
  await page.goto('/hoje/');
  await expect(page).toHaveURL(/\/entrar\/$/);
});

test('apagar conta pede confirmação e apaga tudo', async ({ page }) => {
  await page.goto('/voce/privacidade/');
  await page.getByRole('button', { name: 'Apagar conta e dados' }).click();
  const apagar = page.getByRole('button', { name: 'Apagar tudo' });
  await expect(apagar).toBeDisabled();
  await page.getByLabel('Entendo que não dá para desfazer.').check();
  await semProblemasGraves(page);
  await apagar.click();
  await expect(page).toHaveURL(/\/entrar\/$/);
});

test('sem internet: o registro fica no aparelho e sobe quando a conexão volta', async ({
  page,
  context,
}) => {
  await page.getByRole('link', { name: 'Registrar algo que vivi' }).click();
  await page.getByLabel('Em poucas palavras').fill('Dancei no aniversário');
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page.getByText(/ficou no aparelho/)).toBeVisible();
  await context.setOffline(false);
  await page.getByRole('link', { name: 'Voltar ao Hoje' }).click();
  await expect(page.getByText('1 experiência vivida até aqui')).toBeVisible();
});

test('página pública de privacidade', async ({ page }) => {
  await page.goto('/privacidade/');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Como cuidamos dos seus dados' }),
  ).toBeVisible();
  await semProblemasGraves(page);
});
