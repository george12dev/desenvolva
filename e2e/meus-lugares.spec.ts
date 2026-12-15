import { expect, test, type Page } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/meus-lugares.md: marcar lugares no Perfil põe os desafios deles primeiro na escada. */
const SHOTS = process.env.SHOTS; // pasta para prints (opcional)
const shot = async (page: Page, name: string) => { if (SHOTS) { await page.waitForTimeout(800); await page.screenshot({ path: `${SHOTS}/${name}.png` }); } };

test.use({ viewport: { width: 390, height: 844 } });

test("seus lugares no Perfil mudam a ordem da escada", async ({ page }) => {
  await enter(page);
  await page.goto("/perfil/");
  const box = page.getByTestId("my-places");
  await box.scrollIntoViewIfNeeded();
  for (const name of ["Rua e passeios", "Shows e festas"]) {
    const chip = box.getByRole("button", { name });
    if (await chip.getAttribute("aria-pressed") !== "true") await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
  }
  await box.evaluate(e => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 90));
  await shot(page, "1-perfil-seus-lugares");

  await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Praticar" }).click();
  const ladder = page.getByTestId("ladder");
  await expect(ladder.getByTestId("ladder-places")).toContainText("Rua e passeios, Shows e festas");
  await ladder.getByRole("heading", { name: "Escolha um para hoje" }).evaluate(e => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 90));
  await shot(page, "2-escada-com-seus-lugares");
});
