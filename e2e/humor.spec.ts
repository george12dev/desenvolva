import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

test("como estou agora: registra, mostra uma sugestão e vira coluna na Evolução", async ({ page }) => {
  await enter(page);
  await page.getByTestId("mood-button").click();
  const sheet = page.getByTestId("mood-sheet");
  await expect(sheet.getByRole("button", { name: "Registrar" })).toBeDisabled();
  await sheet.getByRole("button", { name: "5", exact: true }).click();
  await sheet.getByRole("button", { name: "Mal", exact: true }).click();
  await sheet.getByRole("button", { name: "Registrar" }).click();

  const result = page.getByTestId("mood-result");
  await expect(result).toHaveAttribute("data-level", "media");
  await expect(result.getByRole("button", { name: "Abrir o Kit" })).toBeVisible();
  await expect(page.getByTestId("mood-today")).toContainText("5");

  // de novo, alto: a sugestão muda para respirar
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByTestId("mood-button")).toContainText("o último 5 de 10");
  await page.getByTestId("mood-button").click();
  await page.getByTestId("mood-sheet").getByRole("button", { name: "9", exact: true }).click();
  await page.getByTestId("mood-sheet").getByRole("button", { name: "Registrar" }).click();
  await expect(page.getByTestId("mood-result")).toHaveAttribute("data-level", "alta");
  await expect(page.getByRole("button", { name: /Respirar 3 minutos/ })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.goto("/evolucao/");
  await expect(page.getByTestId("mood-history")).toContainText("Média da ansiedade nesta semana: 7 de 10");
});
