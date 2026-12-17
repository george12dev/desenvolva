import { expect, test, type Page } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/academia-sem-celular.md: desafio leve "Um intervalo sem celular" e frase nova no Kit da academia. */
const SHOTS = process.env.SHOTS; // pasta para prints (opcional)
const shot = async (page: Page, name: string) => { if (SHOTS) { await page.waitForTimeout(800); await page.screenshot({ path: `${SHOTS}/${name}.png` }); } };

test.use({ viewport: { width: 390, height: 844 } });

test("academia: intervalo sem celular na escada leve e frase nova no Kit", async ({ page }) => {
  await enter(page);
  await page.goto("/perfil/");
  const box = page.getByTestId("my-places");
  await box.scrollIntoViewIfNeeded();
  const chip = box.getByRole("button", { name: "Academia e esporte" });
  if (await chip.getAttribute("aria-pressed") !== "true") await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");

  // Praticar: com a academia nos seus lugares, o desafio novo vem primeiro no degrau Leve
  await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Praticar" }).click();
  const ladder = page.getByTestId("ladder");
  await expect(ladder).toContainText("Um intervalo sem celular");
  await ladder.getByRole("heading", { name: "Escolha um para hoje" }).evaluate(e => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 90));
  await shot(page, "1-escada-leve-academia");

  // A ficha do desafio: antes, durante e depois
  await page.getByText("Todos os desafios, com filtro por dificuldade e lugar").click();
  await page.locator(".card", { has: page.getByRole("heading", { name: "Um intervalo sem celular" }) }).last().getByRole("button", { name: "Ver" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Um intervalo só já vale.");
  await expect(dialog).toContainText("Treinar sem se acompanhar");
  await shot(page, "2-desafio-intervalo-sem-celular");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  // Kit: a situação da academia tem a frase do celular
  await page.getByTestId("kit-top").click();
  await page.getByTestId("kit-all").locator("summary").first().click();
  const gym = page.locator('[data-situation="academia"]');
  await gym.locator("summary").click();
  await expect(gym).toContainText("O celular pode ficar no bolso entre as séries.");
  await gym.scrollIntoViewIfNeeded();
  await shot(page, "3-kit-academia");
});
