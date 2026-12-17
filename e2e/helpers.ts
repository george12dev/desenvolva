import { expect, type Page } from '@playwright/test';

/** Entra com uma pessoa de teste nova (modo local). Termina no passo 1 do onboarding. */
export async function entrar(page: Page) {
  await page.goto('/entrar/');
  await page.getByRole('button', { name: 'Entrar (modo local)' }).click();
  await expect(page).toHaveURL(/\/comecar\/$/);
}

/** Entra e conclui o onboarding com 2 objetivos. Termina no Hoje. */
export async function entrarPronto(page: Page) {
  await entrar(page);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Ter mais confiança' }).click();
  await page.getByRole('button', { name: 'Conversar com mais facilidade' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect(page).toHaveURL(/\/hoje\/$/);
}
