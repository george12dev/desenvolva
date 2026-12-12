import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

test("baixar meu diário: escolhe o período e recebe um PDF", async ({ page }) => {
  await enter(page);
  await page.goto("/treinar/?tab=autoestima");
  await page.getByRole("button", { name: "Adicionar", exact: true }).click();
  await page.getByLabel("O que você quer registrar").fill("Sou leal com os amigos");
  await page.getByRole("button", { name: "Adicionar ao inventário" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/perfil/");
  await page.getByRole("button", { name: "Baixar meu diário (PDF)" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Tudo" }).click();
  await expect(sheet.getByText(/Inventário de Valor: \d+/)).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), sheet.getByRole("button", { name: "Baixar PDF" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^meu-diario-\d{4}-\d{2}-\d{2}\.pdf$/);
});

test("pergunta da quinzena: aparece no Início depois do primeiro dia, sem XP, e vira linha na Evolução", async ({ page }) => {
  await page.clock.setFixedTime(new Date(Date.now() + 2 * 864e5));
  await enter(page);
  const card = page.getByTestId("checkin");
  await expect(card).toBeVisible();
  await expect(card).toContainText("não vale XP");
  await card.getByRole("button", { name: "4", exact: true }).click();
  await expect(card).toHaveCount(0);
  await page.goto("/evolucao/");
  await expect(page.getByTestId("checkin-history")).toContainText(/Primeira resposta guardada|Da primeira resposta/);
});
