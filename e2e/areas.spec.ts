import { expect, test } from "@playwright/test";
import { enter, focusOff } from "./helpers";

test("Hoje diz o que treinar agora e Evolução mostra as 7 áreas", async ({ page }) => {
  await focusOff(page);
  await enter(page);
  const card = page.getByTestId("train-now");
  await expect(card).toBeVisible();
  await expect(card.getByText("O que treinar agora")).toBeVisible();
  await card.getByText("Ver minhas áreas").click();
  await expect(card.getByTestId("area-bars")).toBeVisible();
  await card.getByRole("button").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/evolucao/");
  await expect(page.locator("#areas .hbar")).toHaveCount(7);
});
