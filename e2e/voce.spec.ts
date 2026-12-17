import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { entrarPronto } from './helpers';

async function semProblemasGraves(page: Page) {
  const result = await new AxeBuilder({ page }).analyze();
  const graves = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => v.id)).toEqual([]);
}

const abas = (page: Page) => page.getByRole('navigation', { name: 'Principal' });

test.beforeEach(async ({ page }) => {
  await entrarPronto(page);
});

test('Você vazio convida a começar', async ({ page }) => {
  await abas(page).getByRole('link', { name: 'Você' }).click();
  await expect(page.getByText('Aqui vai aparecer o que você viver.')).toBeVisible();
  await semProblemasGraves(page);
});

test('registrar algo que vivi: marco, Você, histórico, busca e apagar', async ({ page }) => {
  await page.getByRole('link', { name: 'Registrar algo que vivi' }).click();
  await expect(page.getByRole('heading', { name: 'O que você viveu?' })).toBeVisible();
  await page.getByLabel('Em poucas palavras').fill('Puxei conversa na fila do pão');
  await page.getByRole('button', { name: 'Confiança e espontaneidade' }).click();
  await page.getByLabel('O que você leva disso?').fill('Ninguém achou estranho.');
  await semProblemasGraves(page);
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('heading', { name: 'Pronto, isso já conta.' })).toBeVisible();
  await expect(page.getByText('Sua primeira experiência vivida')).toBeVisible();
  await page.getByRole('link', { name: 'Voltar ao Hoje' }).click();

  await abas(page).getByRole('link', { name: 'Você' }).click();
  await expect(page.getByRole('heading', { name: '1 experiência vivida' })).toBeVisible();
  await expect(page.getByText('Ninguém achou estranho.')).toBeVisible();
  await semProblemasGraves(page);

  await page.getByRole('link', { name: 'Histórico' }).click();
  await expect(page.getByRole('link', { name: /Puxei conversa na fila do pão/ })).toBeVisible();
  await page.getByLabel('Buscar nos seus registros').fill('xyz-nada');
  await expect(page.getByText('Nada encontrado com essa busca.')).toBeVisible();
  await page.getByLabel('Buscar nos seus registros').fill('ESTRANHO');
  await expect(page.getByRole('link', { name: /Puxei conversa/ })).toBeVisible();
  await semProblemasGraves(page);

  await page.getByRole('link', { name: /Puxei conversa/ }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Puxei conversa na fila do pão' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Apagar registro' }).click();
  await semProblemasGraves(page);
  await page.getByRole('button', { name: 'Apagar', exact: true }).click();
  await expect(page).toHaveURL(/\/voce\/historico\/$/);
  await expect(page.getByText('Ainda não há registros.')).toBeVisible();
});

test('trocar objetivos sem limite', async ({ page }) => {
  await page.goto('/voce/objetivos/');
  const lista = page.getByRole('list', { name: 'Objetivos' });
  await expect(lista.getByRole('button', { name: 'Ter mais confiança' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await lista.getByRole('button', { name: 'Me cobrar menos' }).click();
  await lista.getByRole('button', { name: 'Gostar mais de mim' }).click();
  await semProblemasGraves(page);
  await page.getByRole('button', { name: 'Salvar' }).click();
  await expect(page).toHaveURL(/\/voce\/$/);
  await page.goto('/voce/objetivos/');
  await expect(
    page.getByRole('list', { name: 'Objetivos' }).getByRole('button', { name: 'Me cobrar menos' }),
  ).toHaveAttribute('aria-pressed', 'true');
});
