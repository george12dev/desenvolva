import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { enter, xpOnHome } from "./helpers";

test("Início mostra um único próximo passo e 4 abas", async ({ page }) => {
  await enter(page);
  await expect(page.getByText("Seu próximo passo")).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Começar|Continuar)$/ })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link");
  await expect(nav).toHaveText(["Início", "Praticar", "Biblioteca", "Evolução"]);
  await expect(page.getByText("Seus seis caminhos")).toBeHidden();
  await page.getByText("Ver mais").click();
  await expect(page.getByText("Seus seis caminhos")).toBeVisible();
});

test("concluir a missão sugerida concede XP", async ({ page }) => {
  await enter(page);
  const before = await xpOnHome(page);
  await page.getByRole("button", { name: /^(Começar|Continuar)$/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  await expect(page.locator(".toast")).toContainText("XP");
  await expect.poll(() => xpOnHome(page)).toBeGreaterThan(before);
});

test("sem internet, a ação fica na fila e é enviada quando a conexão volta", async ({ page, context }) => {
  await enter(page);
  const before = await xpOnHome(page);
  await context.route("http://localhost:8787/**", r => r.abort("internetdisconnected"));
  await page.getByRole("button", { name: /^(Começar|Continuar)$/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Concluir/ }).click();
  await page.getByRole("button", { name: "Registrar participação" }).click();
  await expect(page.locator(".toast")).toContainText("Guardado neste aparelho");
  await expect(page.locator(".banner.soft")).toContainText("aguarda envio");
  await context.unroute("http://localhost:8787/**");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.locator(".toast")).toContainText("enviado");
  await expect(page.locator(".banner.soft")).toHaveCount(0);
  await expect.poll(() => xpOnHome(page)).toBeGreaterThan(before);
});

test("abas funcionam pelo teclado e folhas devolvem o foco", async ({ page }) => {
  await enter(page);
  await page.goto("/treinar/");
  await page.locator("#tab-missoes").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#tab-laboratorio")).toBeFocused();
  await expect(page.getByRole("tabpanel")).toContainText("Novo experimento");
  await page.goto("/");
  const start = page.getByRole("button", { name: /^(Começar|Continuar)$/ });
  await start.focus(); await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(start).toBeFocused();
});

for (const path of ["/", "/treinar/", "/treinar/?tab=laboratorio", "/treinar/?tab=mindfulness", "/treinar/?tab=autoestima", "/biblioteca/", "/evolucao/", "/evolucao/?tab=jornada", "/perfil/"]) {
  test(`acessibilidade sem violações: ${path}`, async ({ page }) => {
    await enter(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "best-practice"]).analyze();
    expect(r.violations.map(v => `${v.id}: ${v.nodes[0]?.target.join(" ")}`)).toEqual([]);
  });
}
