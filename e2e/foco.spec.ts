import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

test("Meu foco: ligado por padrão deixa o Hoje enxuto, e o Perfil desliga", async ({ page }) => {
  await enter(page);
  await expect(page.getByText("Meta de hoje", { exact: true })).toBeVisible();
  await expect(page.getByTestId("focus-note")).toContainText("autoestima e confiança");
  await expect(page.locator('.daylist li[data-kind="npc"]')).toHaveCount(0);
  await expect(page.getByTestId("train-now")).toHaveCount(0);
  await expect(page.getByTestId("kit-button")).toBeVisible();
  await page.goto("/perfil/");
  const sw = page.getByRole("switch", { name: "Meu foco" });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await page.goto("/");
  await expect(page.getByTestId("train-now")).toBeVisible();
  await expect(page.getByTestId("focus-note")).toHaveCount(0);
});
