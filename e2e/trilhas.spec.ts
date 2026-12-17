import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/trilhas.md: o Mapa mostra as trilhas; começar mostra o passo 1; fazer o passo avança a trilha. */
test("começar a trilha Puxar conversa e fazer o primeiro passo", async ({ page }) => {
  await enter(page);
  await page.goto("/mapa/");
  const sec = page.locator("#trilhas");
  await expect(sec.getByRole("heading", { name: "Trilhas" })).toBeVisible();
  const item = sec.locator('[data-trail-item="puxar-conversa"]');
  await expect(item).toBeVisible();
  await item.getByRole("button", { name: "Começar" }).click();
  const card = sec.locator('[data-trail="puxar-conversa"]');
  await expect(card).toBeVisible();
  await expect(card).toHaveAttribute("data-step", "0");
  await card.getByRole("button", { name: "Ler" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Atenção autofocada" })).toBeVisible();
  await dialog.getByRole("button", { name: /Marcar como estudado/ }).click();
  await page.keyboard.press("Escape");
  await expect(card).toHaveAttribute("data-step", "1");
  await card.getByRole("button", { name: "Pausar trilha" }).click();
  await expect(sec.locator('[data-trail-item="puxar-conversa"]').getByText(/Pausada no passo 2/)).toBeVisible();
});

/* docs/specs/abas-novas.md: Trilhas fica em Praticar, também com o RPG discreto; a trilha começada hoje aparece no Hoje. */
test("trilha começada hoje aparece no Hoje, e Trilhas fica em Praticar com o RPG discreto", async ({ page }) => {
  await enter(page);
  const nav = page.getByRole("navigation", { name: "Navegação principal" });
  await nav.getByRole("link", { name: "Praticar" }).click();
  await page.getByRole("navigation", { name: "Partes de Praticar" }).getByRole("link", { name: "Trilhas" }).click();
  await expect(page).toHaveURL(/\/mapa\/$/);
  await page.locator('[data-trail-item="sair-da-cabeca"]').getByRole("button", { name: "Começar" }).click();
  await expect(page.locator('#trilhas [data-trail="sair-da-cabeca"]')).toBeVisible();
  await nav.getByRole("link", { name: "Hoje" }).click();
  const card = page.getByTestId("today-trail");
  await expect(card).toContainText("Sua trilha · Sair da cabeça");
  await expect(card.getByRole("button")).toBeVisible();
  await expect(page.getByTestId("train-now")).toHaveCount(0); // troca de lugar, o Hoje não ganha item
  await page.goto("/perfil/");
  await page.getByRole("switch", { name: "RPG discreto" }).click();
  await expect(page.getByRole("switch", { name: "RPG discreto" })).toHaveAttribute("aria-checked", "true");
  await expect(nav.getByRole("link")).toHaveText(["Hoje", "Experimentos", "Praticar", "Você"]);
  await page.goto("/mapa/");
  await expect(nav.getByRole("link", { name: "Praticar" })).toHaveAttribute("aria-current", "page");
  await page.goto("/jornada/");
  await expect(nav.getByRole("link", { name: "Você" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("navigation", { name: "Partes de Você" }).getByRole("link", { name: "Jornada" })).toBeVisible();
  await page.goto("/perfil/");
  await page.getByRole("switch", { name: "RPG discreto" }).click();
  await expect(page.getByRole("switch", { name: "RPG discreto" })).toHaveAttribute("aria-checked", "false");
});

/* docs/specs/trilhas-a-vista.md: as duas ações do Laboratório ficam no topo de Praticar. */
test("Praticar mostra Registrar pensamento e Novo experimento no topo", async ({ page }) => {
  await enter(page);
  await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Praticar" }).click();
  const quick = page.getByTestId("practice-quick");
  await quick.getByRole("button", { name: "Novo experimento" }).click();
  await expect(page.getByTestId("experiment")).toBeVisible();
  await page.keyboard.press("Escape");
  await quick.getByRole("button", { name: "Registrar pensamento" }).click();
  await expect(page.getByRole("dialog")).toContainText("O que passou na sua cabeça?");
});

/* docs/specs/repetir-passo-da-trilha.md: passo feito ganha "Repetir", abre a mesma coisa e a trilha não volta. */
test("repetir um passo já feito da trilha", async ({ page }) => {
  await enter(page);
  await page.goto("/mapa/");
  const sec = page.locator("#trilhas");
  await sec.locator('[data-trail-item="falar-em-grupo"]').getByRole("button", { name: /^(Começar|Voltar)$/ }).click();
  const card = sec.locator('[data-trail="falar-em-grupo"]');
  await expect(card).toBeVisible();
  const dialog = page.getByRole("dialog");
  // o passo 1 é uma lição: se ainda não foi lida em outro teste, lê agora
  if ((await card.getAttribute("data-step")) === "0") {
    await card.getByRole("button", { name: "Ler" }).click();
    await dialog.getByRole("button", { name: /Marcar como estudado/ }).click();
    await page.keyboard.press("Escape");
  }
  await expect(card).not.toHaveAttribute("data-step", "0");
  const step = await card.getAttribute("data-step");
  await card.getByText("Ver todos os passos").click();
  await expect(card.locator(`[data-step-item="${step}"]`).getByRole("button", { name: "Repetir" })).toHaveCount(0);
  await card.locator('[data-step-item="0"]').getByRole("button", { name: "Repetir" }).click();
  await expect(dialog.getByRole("heading", { name: "O efeito holofote" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toHaveAttribute("data-step", step!);
});
