import { expect, test, type Locator, type Page } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/escada-de-desafios.md: a escada fica no topo de Praticar e abre pelo Hoje; o escolhido vira a tarefa de hoje. */
const SHOTS = process.env.SHOTS; // pasta para prints (opcional)
const shot = async (page: Page, name: string, top?: Locator) => {
  if (!SHOTS) return;
  await page.waitForTimeout(4000); // espera o aviso sumir
  if (top) await top.evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 90));
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

test.use({ viewport: { width: 390, height: 844 } });

test("escolher um desafio na escada troca a tarefa do dia, pelo Praticar e pelo Hoje", async ({ page }) => {
  await enter(page);
  const nav = page.getByRole("navigation", { name: "Navegação principal" });
  // se um teste anterior escolheu "parar por hoje", volta
  const back = page.getByRole("button", { name: "Mudei de ideia, quero continuar" });
  if (await back.isVisible()) await back.click();
  const prefer = page.getByTestId("prefer-challenge");
  if (await prefer.isVisible()) { await prefer.scrollIntoViewIfNeeded(); await shot(page, "1-hoje-prefiro-um-desafio"); }

  // Praticar: a escada no topo, degrau 1 aberto e os de cima fechados
  await nav.getByRole("link", { name: "Praticar" }).click();
  const ladder = page.getByTestId("ladder");
  await expect(ladder).toBeVisible();
  await expect(ladder.getByRole("button", { name: /Degrau 1 · Leve/ })).toHaveAttribute("aria-current", "step");
  await expect(ladder.getByRole("button", { name: /Degrau 3 · Intensa/ })).toBeDisabled();
  const opts = ladder.getByTestId("ladder-option");
  await expect(opts).toHaveCount(3);
  const first = await opts.first().locator("b").innerText();
  await opts.first().getByRole("button", { name: "Escolher" }).click();
  await expect(ladder.getByText("Tarefa de hoje", { exact: true })).toBeVisible();
  await shot(page, "4-praticar-escada-no-topo", page.locator(".card", { has: ladder }));

  // Hoje: o desafio virou a tarefa 1, e dá para trocar pela escada
  await nav.getByRole("link", { name: "Hoje" }).click();
  const mission = page.locator('.daylist li[data-kind="mission"]');
  await expect(mission).toContainText(first);
  await expect(prefer).toHaveText(/Trocar de desafio/);
  await prefer.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Sua escada de desafios" })).toBeVisible();
  await shot(page, "2-escada");
  const other = dialog.getByTestId("ladder-option").filter({ has: page.getByRole("button", { name: "Escolher" }) }).first();
  const name = await other.locator("b").innerText();
  await other.getByRole("button", { name: "Escolher" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(mission).toContainText(name);
  await shot(page, "3-desafio-virou-tarefa", page.locator(".next.day"));
});

/* docs/specs/quanto-me-vigiei.md: pergunta opcional ao concluir um desafio de atenção, e a linha na Evolução. */
test("quanto você ficou se vigiando: responder ao concluir e ver na Evolução", async ({ page }) => {
  await enter(page);
  await page.goto("/treinar/");
  const det = page.locator("details", { has: page.getByText("Todos os desafios, com filtro") });
  await det.locator("summary").click();
  for (const v of [8, 6]) {
    const card = det.locator(".mcard", { hasText: "Deixar o olhar passear" });
    await card.getByRole("button", { name: "Ver" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Concluir" }).click();
    const scale = dialog.getByTestId("watch-scale");
    await expect(scale).toContainText("Quanto você ficou se vigiando?");
    await scale.getByRole("button", { name: String(v), exact: true }).click();
    if (v === 6) await shot(page, "6-concluir-quanto-se-vigiou", scale);
    await dialog.getByRole("button", { name: "Registrar participação" }).click();
    await expect(dialog.getByTestId("watch-scale")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await page.goto("/evolucao/");
  const hist = page.getByTestId("watch-history");
  await expect(hist).toContainText("Quanto você se vigiou");
  await expect(hist.locator("circle")).toHaveCount(2);
  await shot(page, "7-evolucao-quanto-se-vigiou", hist);
});
