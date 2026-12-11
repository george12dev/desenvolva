import { expect, type Page } from "@playwright/test";

/** Entra no modo local e passa pela tela de boas-vindas, se aparecer. */
export async function enter(page: Page) {
  await page.goto("/");
  const local = page.getByRole("button", { name: "Entrar no modo local" });
  const nav = page.getByRole("navigation", { name: "Navegação principal" });
  // a primeira compilação do Next em modo dev pode demorar
  await expect(nav.or(local)).toBeVisible({ timeout: 40_000 });
  if (await local.isVisible()) await local.click();
  await expect(nav).toBeVisible({ timeout: 20_000 });
  const skip = page.getByRole("button", { name: "Pular e começar" });
  if (await skip.isVisible({ timeout: 1500 }).catch(() => false)) await skip.click();
  // a tela de boas-vindas pode surgir um pouco depois (primeira compilação): pula quando aparecer
  await expect(async () => {
    if (await skip.isVisible()) await skip.click();
    await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  // dica da barra de janelas (só na primeira vez)
  const ok = page.getByRole("button", { name: "Entendi" });
  if (await ok.isVisible({ timeout: 1000 }).catch(() => false)) await ok.click();
}

export const xpOnHome = async (page: Page) => Number(await page.locator(".lvstrip .gold").innerText());

/** Botão do próximo passo do Início quando ele é uma missão (pede "outra sugestão" até chegar numa). */
export async function suggestedMission(page: Page) {
  // com a missão do checklist feita, o Início pergunta antes de mostrar outra
  const more = page.getByRole("button", { name: /^(Mais uma missão|Mudei de ideia, quero continuar)$/ });
  await expect(page.locator(".next").first()).toBeVisible();
  if (await more.isVisible()) await more.click();
  const card = page.locator(".next[data-kind]");
  for (let i = 0; i < 8; i++) {
    await expect(card).toBeVisible();
    const kind = await card.getAttribute("data-kind");
    if (kind === "activity" || kind === "quest") return page.getByRole("button", { name: /^(Começar|Continuar)$/ });
    const id = await card.getAttribute("data-id");
    await page.getByRole("button", { name: /Outra sugestão/ }).click();
    await expect(card).not.toHaveAttribute("data-id", id ?? "");
  }
  throw new Error("nenhuma missão entre as sugestões");
}
