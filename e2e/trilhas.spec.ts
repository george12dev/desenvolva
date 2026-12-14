import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/trilhas.md: o Mapa mostra as trilhas; começar mostra o passo 1; fazer o passo avança a trilha. */
test("começar a trilha Puxar conversa e fazer o primeiro passo", async ({ page }) => {
  await enter(page);
  await page.goto("/mapa/");
  const sec = page.locator("#trilhas");
  await expect(sec.getByRole("heading", { name: "Trilhas" })).toBeVisible();
  const item = sec.locator('[data-trail-item="puxar-conversa"]');
  await expect(item).toBeVisible();
  await item.getByRole("button", { name: "Começar" }).click();
  const card = sec.locator('[data-trail="puxar-conversa"]');
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-step", "0");
  await card.getByRole("button", { name: "Ler" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Atenção autofocada" })).toBeVisible();
  await dialog.getByRole("button", { name: /Marcar como estudado/ }).click();
  await page.keyboard.press("Escape");
  await expect(card).toHaveAttribute("data-step", "1");
  await card.getByRole("button", { name: "Pausar trilha" }).click();
  await expect(sec.locator('[data-trail-item="puxar-conversa"]').getByText(/Pausada no passo 2/)).toBeVisible();
});
