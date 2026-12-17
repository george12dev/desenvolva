import { expect, test } from "@playwright/test";
import { enter, focusOff } from "./helpers";

test("Evolução mostra as 7 áreas", async ({ page }) => {
  await focusOff(page);
  await enter(page);
  await page.goto("/evolucao/#areas"); // abre "Mais detalhes" (docs/specs/evolucao-por-pilar.md)
  await expect(page.locator("#areas .hbar")).toHaveCount(7);
  await expect(page.locator("#areas")).toBeVisible();
  // no topo: o que você fez em cada pilar
  await page.goto("/evolucao/");
  await expect(page.getByTestId("pillar-actions").locator(".hbar")).toHaveCount(3);
  await expect(page.getByTestId("more-evolution")).not.toHaveAttribute("open", "");
});
