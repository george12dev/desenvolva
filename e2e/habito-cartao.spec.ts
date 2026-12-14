import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/dentro-fora-habito-cartao.md: o teste curto de hábito conclui em 4 passos e vira um cartão no Kit. */
test("testar um hábito de proteção e ler o cartão no Kit", async ({ page }) => {
  await enter(page);
  await page.goto("/laboratorio/");
  await page.getByTestId("lab-new").getByRole("button", { name: "Testar um hábito" }).click();
  const d = page.getByTestId("habit-test");
  await d.getByLabel("Onde").fill("Fila do mercado");
  await d.getByRole("button", { name: "Continuar" }).click();
  await d.getByRole("button", { name: "Ficar no celular" }).click();
  await d.getByRole("button", { name: "Continuar" }).click();
  await expect(d.getByRole("heading", { name: "Sem esse hábito, o que você acha que vai acontecer?" })).toBeVisible();
  await d.getByLabel("O que você acha que vai acontecer").fill("Alguém vai comentar que estou parado sem fazer nada");
  await d.getByRole("button", { name: /Já fiz, registrar/ }).click();
  await d.getByRole("button", { name: "Não aconteceu" }).click();
  await d.getByLabel("O que você leva disso?").fill("Ninguém comentou; deu para esperar sem o celular.");
  await d.getByRole("button", { name: "Concluir teste" }).click();
  await expect(page.getByText(/virou um cartão no seu Kit/)).toBeVisible();

  await page.goto("/");
  await page.getByRole("button", { name: /^Kit/ }).first().click();
  await page.getByTestId("kit-all").locator("summary").first().click(); // cartões ficam em "Outra coisa"
  const cards = page.getByTestId("pocket-cards");
  await cards.locator("summary").click();
  const card = cards.locator(".pcard").first();
  await expect(card).toContainText("Alguém vai comentar");
  await card.click();
  await expect(card).toContainText("deu para esperar sem o celular");
  await expect(card).toContainText("Testado em: Fila do mercado");
});

/* Data opcional: experimento marcado para amanhã não entra na Meta de hoje e mostra o dia no Laboratório. */
test("teste de hábito com data marcada para amanhã", async ({ page }) => {
  await enter(page);
  await page.goto("/laboratorio/");
  await page.getByTestId("lab-new").getByRole("button", { name: "Testar um hábito" }).click();
  const d = page.getByTestId("habit-test");
  await d.getByLabel("Onde").fill("Padaria cheia");
  await d.getByRole("button", { name: "Continuar" }).click();
  await d.getByRole("button", { name: "Ensaiar frases" }).click();
  await d.getByRole("button", { name: "Continuar" }).click();
  await d.getByTestId("fear-options").getByRole("button", { name: "Vou travar" }).click();
  await expect(d.getByLabel("O que você acha que vai acontecer")).toHaveValue("Vou travar");
  await d.getByTestId("plan-day").getByRole("button", { name: "Amanhã" }).click();
  await expect(d.getByText(/só vai lembrar dele a partir de/)).toBeVisible();
  await d.getByRole("button", { name: "Fazer depois" }).click();
  await expect(page.getByText(/Para \d\d\/\d\d\./).first()).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("Registrar o resultado do experimento")).toHaveCount(0);
});
