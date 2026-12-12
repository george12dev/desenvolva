import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

test("Personagem › Aparência troca corpo e pele, e a escolha fica salva", async ({ page }) => {
  await enter(page);
  await page.goto("/jornada/");
  const sprite = page.locator(".charsheet .stage canvas");
  const before = await sprite.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.getByRole("button", { name: "Aparência" }).click(); // abre numa janela, a ficha fica curta
  const body = page.getByRole("group", { name: "Corpo" });
  await expect(body.getByRole("button", { name: /Neutro/ })).toHaveAttribute("aria-pressed", "true");
  await body.getByRole("button", { name: /Masculino/ }).click();
  await expect(body.getByRole("button", { name: /Masculino/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("group", { name: "Tom de pele" }).getByRole("button", { name: "Pele morena", exact: true }).click();
  await expect.poll(() => sprite.evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(before);
  await page.reload();
  await page.getByRole("button", { name: "Aparência" }).click();
  await expect(page.getByRole("group", { name: "Corpo" }).getByRole("button", { name: /Masculino/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("group", { name: "Tom de pele" }).getByRole("button", { name: "Pele morena", exact: true })).toHaveAttribute("aria-pressed", "true");
  const axe = await new AxeBuilder({ page }).include(".charsheet").include("[role=dialog]").analyze();
  expect(axe.violations).toEqual([]);
});
