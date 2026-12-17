import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/olhar-4-semanas.md: com o foco ligado, a trilha vem primeiro; começar mostra as 4 semanas e o passo 1. */
test("Olhar livre em 4 semanas: aparece primeiro com o foco e mostra as 4 semanas", async ({ page }) => {
  const shots = process.env.SHOTS;
  await enter(page);
  await page.goto("/mapa/");
  const sec = page.locator("#trilhas");
  const first = sec.locator("[data-trail-item]").first();
  await expect(first).toHaveAttribute("data-trail-item", "olhar-livre");
  if (shots) { await first.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${shots}/1-lista-de-trilhas.png` }); }
  await first.getByRole("button", { name: "Começar" }).click();
  const card = sec.locator('[data-trail="olhar-livre"]');
  await expect(card).toHaveAttribute("data-step", "0");
  await expect(card.locator(".trail-stages li")).toHaveText(["Semana 1: largar a regra", "Semana 2: rua tranquila", "Semana 3: lugar cheio", "Semana 4: lugar difícil"]);
  await expect(card.locator(".trail-next b")).toHaveText("Não existe jeito certo de olhar");
  if (shots) {
    await page.waitForTimeout(5000); // espera o aviso "começou" sumir
    await card.scrollIntoViewIfNeeded();
    await card.screenshot({ path: `${shots}/2-trilha-ativa.png` });
    await card.getByText("Ver todos os passos").click();
    await page.setViewportSize({ width: 412, height: 2600 }); // tela alta: a lista inteira sem o topo e as abas por cima
    await card.screenshot({ path: `${shots}/3-todos-os-passos.png` });
  }
});
