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

/* docs/specs/lembrar-das-provas.md: ao testar de novo a mesma situação, aparece o que você imaginou e o que aconteceu. */
test("testar de novo mostra o que você já descobriu nessa situação", async ({ page }) => {
  await enter(page);
  await page.goto("/laboratorio/");
  await page.getByTestId("lab-new").getByRole("button", { name: "Testar um hábito" }).click();
  const d = page.getByTestId("habit-test");
  await d.getByLabel("Onde").fill("Ônibus lotado");
  await d.getByRole("button", { name: "Continuar" }).click();
  await d.getByRole("button", { name: "Ficar no celular" }).click();
  await d.getByRole("button", { name: "Continuar" }).click();
  await expect(d.getByTestId("past-proof")).toHaveCount(0); // primeira vez: nada para lembrar
  await d.getByLabel("O que você acha que vai acontecer").fill("Vão achar estranho eu sem o celular");
  await d.getByRole("button", { name: /Já fiz, registrar/ }).click();
  await d.getByRole("button", { name: "Não aconteceu" }).click();
  await d.getByLabel("O que você leva disso?").fill("Ninguém ligou.");
  await d.getByRole("button", { name: "Concluir teste" }).click();
  await expect(page.getByText(/virou um cartão no seu Kit/)).toBeVisible();
  const none = page.getByRole("button", { name: "Nenhum", exact: true });
  if (await none.waitFor({ state: "visible", timeout: 4000 }).then(() => true, () => false)) await none.click();
  await page.keyboard.press("Escape");

  await page.reload();
  await page.getByRole("button", { name: /Ônibus lotado/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Testar de novo" }).click();
  const again = page.getByTestId("habit-test");
  await expect(again.getByLabel("Onde")).toHaveValue("Ônibus lotado");
  await again.getByRole("button", { name: "Continuar" }).click();
  await again.getByRole("button", { name: "Ficar no celular" }).click();
  await again.getByRole("button", { name: "Continuar" }).click();
  const proof = again.getByTestId("past-proof");
  await expect(proof).toContainText("Você já testou isso");
  await expect(proof).toContainText("Vão achar estranho eu sem o celular");
  await expect(proof).toContainText("Não aconteceu");
  await expect(proof).toContainText("Ninguém ligou.");
});

/* docs/specs/habitos-do-dia-a-dia.md: contar como foi uma saída em 4 passos de toque; os hábitos vão para o Testar um hábito. */
test("contar como foi uma saída", async ({ page }) => {
  await enter(page);
  await page.goto("/laboratorio/");
  await page.getByTestId("lab-new").getByRole("button", { name: /Contar como foi/ }).click();
  const d = page.getByTestId("outing-report");
  await d.getByRole("button", { name: "Shopping" }).click();
  await d.getByRole("button", { name: "Parque" }).click();
  await expect(d.getByLabel("Onde você foi")).toHaveValue("Shopping, Parque");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/1-onde.png` });
  await d.getByRole("button", { name: "Continuar" }).click();
  await d.getByRole("button", { name: "Escanear o lugar" }).click();
  await d.getByRole("button", { name: "Falar mais baixo" }).click();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/2-habitos.png` });
  await d.getByRole("button", { name: "Continuar" }).click();
  await d.getByTestId("fear-options").getByRole("button", { name: "Vão ficar me olhando" }).click();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/3-o-que-achou.png` });
  await d.getByRole("button", { name: "Continuar" }).click();
  await d.getByRole("button", { name: "Em parte" }).click();
  await d.getByLabel(/O que você leva disso/).fill("Fiquei tenso, mas fui me soltando.");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/4-aconteceu.png` });
  await d.getByRole("button", { name: "Registrar saída" }).click();
  await expect(page.getByText(/Saída registrada/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".card", { has: page.getByRole("heading", { name: "Como você mais se protege" }) })).toContainText("Falar mais baixo");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/5-laboratorio.png`, fullPage: true });

  await page.getByTestId("lab-new").getByRole("button", { name: "Testar um hábito" }).click();
  const h = page.getByTestId("habit-test");
  await h.getByLabel("Onde").fill("Mercado");
  await h.getByRole("button", { name: "Continuar" }).click();
  await expect(h.getByRole("button", { name: "Falar mais baixo" })).toBeVisible();
});

/* docs/specs/habitos-do-dia-a-dia.md: na hora, o Kit abre o guia de 1 minuto do modo vigia. */
test("guia de 1 minuto do modo vigia no Kit", async ({ page }) => {
  await enter(page);
  await page.getByTestId("kit-button").click();
  const dlg = page.getByRole("dialog");
  await expect(dlg.getByTestId("kit-now").locator("button[data-now]")).toHaveCount(5);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/7-kit-pergunta.png` });
  await dlg.getByRole("button", { name: /Estou me vigiando/ }).click();
  const g = page.getByTestId("vigia-guide");
  await expect(g.getByRole("heading", { name: "Dê nome" })).toBeVisible();
  await g.getByRole("button", { name: /Próximo/ }).click();
  await g.getByRole("button", { name: /Próximo/ }).click();
  await g.getByRole("button", { name: "Um som que eu ouço" }).click();
  await expect(g.getByRole("button", { name: /Um som que eu ouço/ })).toHaveAttribute("aria-pressed", "true");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/8-guia-tres-coisas.png` });
  await g.getByRole("button", { name: /Próximo/ }).click();
  await expect(g).toContainText("quantas pessoas estão olhando");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/9-guia-confira.png` });
  await g.getByRole("button", { name: /Próximo/ }).click();
  await g.getByRole("button", { name: /Pronto/ }).click();
  await expect(g.getByRole("heading", { name: "Você voltou para fora" })).toBeVisible();
});

/* A trilha Sair do modo vigia vira um treino de 6 saídas, sempre com antes, durante e depois. */
test("trilha Sair do modo vigia mostra as 6 saídas", async ({ page }) => {
  await enter(page);
  await page.goto("/mapa/");
  await page.locator("[data-trail-item='sair-do-modo-vigia']").getByRole("button", { name: "Começar" }).click();
  const card = page.locator("[data-trail='sair-do-modo-vigia']").first();
  await card.getByText("Ver todos os passos").click();
  await expect(card.getByText("Saídas 3 e 4: lugar com mais gente")).toBeVisible();
  await expect(card).toContainText("Durante: se a tensão vier, abra o Kit");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/10-trilha-saidas.png`, fullPage: true });
});
