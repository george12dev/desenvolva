import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { entrar, entrarPronto } from './helpers';

async function semProblemasGraves(page: Page) {
  const result = await new AxeBuilder({ page }).analyze();
  const graves = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => v.id)).toEqual([]);
}

test('sem login, as abas mandam para Entrar', async ({ page }) => {
  await page.goto('/hoje/');
  await expect(page).toHaveURL(/\/entrar\/$/);
  await expect(page.getByText('Só para maiores de 18 anos.')).toBeVisible();
  await semProblemasGraves(page);
});

test('entrar, aceitar, escolher objetivos e chegar no Hoje', async ({ page }) => {
  await entrar(page);
  await expect(page.getByText('1 de 3')).toBeVisible();
  await semProblemasGraves(page);

  const continuar = page.getByRole('button', { name: 'Continuar' });
  await expect(continuar).toBeDisabled();
  await page.getByRole('checkbox').check();
  await continuar.click();

  await expect(page.getByRole('heading', { name: 'O que você quer desenvolver?' })).toBeVisible();
  await expect(continuar).toBeDisabled();
  // Sem limite: dá para marcar todos.
  const opcoes = page.getByRole('list', { name: 'Objetivos' }).getByRole('button');
  for (const opcao of await opcoes.all()) await opcao.click();
  await expect(page.getByText('8 escolhido(s)')).toBeVisible();
  await semProblemasGraves(page);
  await continuar.click();

  await expect(page.getByRole('heading', { name: 'Tudo pronto.' })).toBeVisible();
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(page).toHaveURL(/\/hoje\/$/);
});

test('quem sai no meio volta no passo onde parou', async ({ page }) => {
  await entrar(page);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('2 de 3')).toBeVisible();

  await page.goto('/hoje/');
  await expect(page).toHaveURL(/\/comecar\/$/);
  await expect(page.getByText('2 de 3')).toBeVisible();
});

test('quem já terminou não vê o onboarding de novo', async ({ page }) => {
  await entrarPronto(page);
  await page.goto('/comecar/');
  await expect(page).toHaveURL(/\/hoje\/$/);
});
