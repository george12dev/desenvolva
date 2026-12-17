import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

test("Uma qualidade sua: responder no Hoje guarda no Inventário de Valor", async ({ page }) => {
  await enter(page); // com Meu foco (autoestima e confiança), o cartão fica no Hoje
  // o modo local usa uma conta só: tira o que outros testes puseram no Inventário (com algo de hoje, o cartão some)
  await page.goto("/treinar/?tab=autoestima");
  const remove = page.getByRole("button", { name: "Remover" });
  await expect(page.getByRole("heading", { name: "Inventário de Valor" })).toBeVisible();
  while (await remove.count()) { const n = await remove.count(); await remove.first().click(); await expect(remove).toHaveCount(n - 1); }
  await page.goto("/");
  const card = page.getByTestId("quality");
  await expect(card).toBeVisible();
  await card.getByText("Não vem nada? Escolha uma").click();
  await card.getByRole("button", { name: "Paciência" }).click();
  await expect(card.getByRole("textbox")).toHaveValue("Paciência");
  await card.getByRole("button", { name: "Guardar" }).click();
  await expect(card.getByText("Guardado no seu Inventário de Valor.")).toBeVisible();
  await card.getByRole("button", { name: "Fechar" }).click();
  await expect(card).toHaveCount(0);
  await page.goto("/treinar/?tab=autoestima");
  await expect(page.getByText("Paciência").first()).toBeVisible();
});
