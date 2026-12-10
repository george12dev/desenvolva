import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("admin edita um conteúdo e o app recebe a mudança em segundos", async ({ page, request }) => {
  await page.goto("http://localhost:3001/");
  await page.getByRole("button", { name: "Entrar no modo local" }).click();
  await expect(page.getByRole("heading", { name: "Conteúdo" })).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: /Três detalhes do lugar|a6/ }).first().click();
  const name = page.getByRole("dialog").getByLabel("Nome");
  const novo = `Três detalhes do lugar ${Date.now() % 1000}`;
  await name.fill(novo);
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.locator(".toast")).toContainText("Conteúdo salvo");
  await expect.poll(async () => {
    const c = await (await request.get("http://localhost:8787/v1/content")).json();
    return c.activities.find((a: { id: string }) => a.id === "a6")?.name;
  }, { timeout: 10_000 }).toBe(novo);
});

test("o app de quem usa não tem mais /admin", async ({ request }) => {
  expect((await request.get("http://localhost:3000/admin/")).status()).toBe(404);
});
