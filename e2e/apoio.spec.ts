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

test('Apoio: 8 momentos, ferramenta, "Ver outra", texto e CVV', async ({ page }) => {
  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Apoio' })
    .click();
  await expect(page.getByRole('list', { name: 'Momentos' }).getByRole('listitem')).toHaveCount(8);
  await expect(page.getByRole('link', { name: '188' })).toHaveAttribute('href', 'tel:188');
  await semProblemasGraves(page);

  await page.getByRole('link', { name: 'Sinto que todos estão olhando' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cada um na sua' })).toBeVisible();
  await page.getByRole('button', { name: 'Ver outra' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Cinco coisas à sua volta' }),
  ).toBeVisible();
  await semProblemasGraves(page);

  await page.getByRole('link', { name: /Entender por quê/ }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Os outros reparam menos do que parece' }),
  ).toBeVisible();
  await semProblemasGraves(page);
  await page.getByRole('link', { name: 'Sentar no meio' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Sentar no meio' })).toBeVisible();
});

test('a experiência leva ao texto que explica o porquê', async ({ page }) => {
  await page.goto('/experiencias/reparar-tres-sons/');
  await page.getByRole('link', { name: /Entender por quê/ }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Quando a atenção vira para dentro' }),
  ).toBeVisible();
});

test('biblioteca em Você', async ({ page }) => {
  await page.goto('/voce/');
  await page.getByRole('link', { name: 'Biblioteca' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Biblioteca' })).toBeVisible();
  await semProblemasGraves(page);
  await page.getByRole('link', { name: /O que depende de você/ }).click();
  await expect(page.getByText(/Os estoicos/)).toBeVisible();
});
