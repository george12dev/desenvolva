/* O que o app precisa para outras pessoas usarem: aceite de dados sensíveis, contato sem e-mail, termos. */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

test("Perfil mostra o aceite de dados e envia mensagem ao responsável", async ({ page }) => {
  await enter(page);
  await page.goto("/perfil/");
  await expect(page.getByTestId("consent-info")).toContainText("Você aceitou o uso de dados sensíveis");
  await page.getByRole("button", { name: "Falar com o responsável" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Assunto").selectOption("sugestao");
  await dlg.getByLabel("Mensagem").fill("Seria bom ter mais tarefas para o trabalho.");
  await dlg.getByRole("button", { name: "Enviar" }).click();
  await expect(dlg.getByTestId("contact-sent")).toContainText("Mensagem enviada");
});

test("Privacidade e Termos são públicos, sem e-mail à mostra, e o formulário funciona sem login", async ({ page }) => {
  await page.goto("/privacidade/");
  await expect(page.getByRole("heading", { name: "Política de privacidade" })).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole("heading", { name: "Por que podemos usar (base legal)" })).toBeVisible();
  await expect(page.locator("a[href^='mailto:']")).toHaveCount(0);
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations.map(v => v.id)).toEqual([]);
  await page.getByLabel("Mensagem").fill("Quero saber quais dados meus vocês guardam.");
  await page.getByLabel("Seu e-mail para resposta (opcional)").fill("pessoa@exemplo.com");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByTestId("contact-sent")).toContainText("pessoa@exemplo.com");
  await page.getByRole("link", { name: "Termos" }).click();
  await expect(page.getByRole("heading", { name: "Termos de uso" })).toBeVisible();
});

test("admin vê as mensagens e a contagem anônima de uso", async ({ page }) => {
  await page.goto("http://localhost:3001/");
  const local = page.getByRole("button", { name: "Entrar no modo local" });
  const tab = page.getByRole("tab", { name: /^Mensagens/ });
  await expect(tab.or(local)).toBeVisible({ timeout: 40_000 });
  if (await local.isVisible()) await local.click();
  await tab.click();
  await expect(page.getByTestId("admin-msg").filter({ hasText: "Quero saber quais dados" })).toContainText("pessoa@exemplo.com");
  await page.getByTestId("admin-msg").filter({ hasText: "Quero saber quais dados" }).getByRole("button", { name: "Marcar como resolvida" }).click();
  await expect(page.getByTestId("admin-msg").filter({ hasText: "Quero saber quais dados" }).getByRole("button", { name: "Reabrir" })).toBeVisible();
  await page.getByRole("tab", { name: "Uso" }).click();
  await expect(page.getByTestId("usage-row").first()).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations.map(v => v.id)).toEqual([]);
});
