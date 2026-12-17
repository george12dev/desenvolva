import { expect, test } from "@playwright/test";
import { enter, focusOff } from "./helpers";

test("Evolução mostra as 7 áreas", async ({ page }) => {
  await focusOff(page);
  await enter(page);
  await page.goto("/evolucao/");
  await expect(page.locator("#areas .hbar")).toHaveCount(7);
});
