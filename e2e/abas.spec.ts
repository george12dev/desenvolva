import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { entrarPronto } from './helpers';

const TABS = [
  { label: 'Hoje', path: '/hoje/' },
  { label: 'Experiências', path: '/experiencias/' },
  { label: 'Apoio', path: '/apoio/' },
  { label: 'Você', path: '/voce/' },
];

test.beforeEach(async ({ page }) => {
  await entrarPronto(page);
});

test('a entrada leva ao Hoje', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/hoje\/$/);
});

test('as 4 abas navegam e marcam a aba atual', async ({ page }) => {
  await page.goto('/hoje/');
  const nav = page.getByRole('navigation', { name: 'Principal' });
  for (const tab of TABS) {
    await nav.getByRole('link', { name: tab.label }).click();
    await expect(page).toHaveURL(new RegExp(`${tab.path}$`));
    await expect(nav.getByRole('link', { name: tab.label })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
});

for (const tab of TABS) {
  test(`${tab.label} não tem problemas graves de acessibilidade`, async ({ page }) => {
    await page.goto(tab.path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const result = await new AxeBuilder({ page }).analyze();
    const graves = result.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(graves.map((v) => v.id)).toEqual([]);
  });
}

test('sem erros no console', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  for (const tab of TABS) {
    await page.goto(tab.path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  expect(errors).toEqual([]);
});
