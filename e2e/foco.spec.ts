import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/meu-foco.md e docs/specs/hoje-tres-portas.md: com o foco ligado, o Hoje mostra "Uma qualidade sua"; o Perfil desliga. */
test("Meu foco: ligado por padrão, e o Perfil desliga", async ({ page }) => {
  await enter(page);
  await expect(page.getByTestId("doors")).toBeVisible();
  await expect(page.getByTestId("kit-button")).toBeVisible();
  await page.goto("/perfil/");
  const sw = page.getByRole("switch", { name: "Meu foco" });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await page.goto("/");
  await expect(page.getByTestId("doors")).toBeVisible();
  await page.goto("/perfil/");
  await page.getByRole("switch", { name: "Meu foco" }).click();
});
