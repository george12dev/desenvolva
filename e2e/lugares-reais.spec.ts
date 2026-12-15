import { expect, test, type Locator, type Page } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/lugares-reais-e-participar.md: aviso fixo nos desafios, desafios novos, situações novas no Kit e o norte na Evolução. */
const SHOTS = process.env.SHOTS; // pasta para prints (opcional)
const shot = async (page: Page, name: string, el?: Locator) => {
  if (!SHOTS) return;
  await page.waitForTimeout(800);
  if (el) await el.evaluate(e => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 90));
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

test.use({ viewport: { width: 390, height: 844 } });

test("desafios mostram o aviso, os lugares novos aparecem e a Evolução mostra o norte", async ({ page }) => {
  await enter(page);
  const nav = page.getByRole("navigation", { name: "Navegação principal" });

  // Praticar: a escada mostra o aviso fixo
  await nav.getByRole("link", { name: "Praticar" }).click();
  const ladder = page.getByTestId("ladder");
  await expect(ladder.getByTestId("challenge-aim")).toContainText("participar sem deixar o controle decidir");
  await shot(page, "1-escada-com-aviso", page.locator(".card", { has: ladder }));

  // Desafio novo: a ficha também mostra o aviso
  await page.getByText("Todos os desafios, com filtro por dificuldade e lugar").click();
  await page.locator(".card", { has: page.getByRole("heading", { name: "Treinar sem se acompanhar" }) }).last().getByRole("button", { name: "Ver" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Treinar sem se acompanhar" })).toBeVisible();
  await expect(dialog.getByTestId("challenge-aim")).toBeVisible();
  await shot(page, "2-desafio-academia");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  // Kit: as situações novas ficam em "Outra coisa"
  await page.getByTestId("kit-top").click();
  await page.getByTestId("kit-all").locator("summary").first().click();
  const show = page.locator('[data-situation="show"]');
  await show.locator("summary").click();
  await expect(show).toContainText("Leve a atenção para a música");
  await expect(page.locator('[data-situation="academia"]')).toBeVisible();
  await expect(page.locator('[data-situation="andar"]')).toBeVisible();
  await show.scrollIntoViewIfNeeded();
  await shot(page, "3-kit-show-ou-evento");
  await page.keyboard.press("Escape");

  // Evolução: o norte no topo
  await page.goto("/evolucao/");
  await expect(page.getByTestId("life-aim")).toContainText("mais no que está vivendo");
  await shot(page, "4-evolucao-seu-norte");
});
