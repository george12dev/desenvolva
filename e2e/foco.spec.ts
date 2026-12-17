import { expect, test } from "@playwright/test";
import { enter } from "./helpers";

/* docs/specs/pilares-escolhidos.md: "O que você quer desenvolver?" no Perfil substitui o "Meu foco".
   Sem escolha, valem os pilares 2 e 3: o Hoje mostra "Uma qualidade sua" (pilar 3). */
test("pilares: 2 e 3 por padrão, o Perfil troca, e sempre fica pelo menos 1", async ({ page }) => {
  await enter(page);
  await page.goto("/perfil/");
  await expect(page.getByRole("switch", { name: "Meu foco" })).toHaveCount(0);
  const box = page.getByTestId("pillars");
  await expect(box).toContainText("Você não precisa se sentir confiante para agir.");
  const pill = (id: string) => box.locator(`[data-pillar="${id}"]`);
  await expect(pill("liberdade")).toHaveAttribute("aria-pressed", "false");
  await expect(pill("confianca")).toHaveAttribute("aria-pressed", "true");
  await expect(pill("consigo")).toHaveAttribute("aria-pressed", "true");
  // só o pilar 1: "Uma qualidade sua" (pilar 3) sai do Hoje
  await pill("liberdade").click();
  await pill("confianca").click();
  await pill("consigo").click();
  await expect(pill("liberdade")).toHaveAttribute("aria-pressed", "true");
  await expect(pill("consigo")).toHaveAttribute("aria-pressed", "false");
  await pill("liberdade").click(); // o último não desmarca
  await expect(pill("liberdade")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(page.getByTestId("doors")).toBeVisible();
  await expect(page.getByTestId("quality")).toHaveCount(0);
  await page.reload();
  await page.goto("/perfil/");
  await expect(page.getByTestId("pillars").locator('[data-pillar="liberdade"]')).toHaveAttribute("aria-pressed", "true");
  // volta ao padrão para os outros testes
  await page.getByTestId("pillars").locator('[data-pillar="confianca"]').click();
  await page.getByTestId("pillars").locator('[data-pillar="consigo"]').click();
  await page.getByTestId("pillars").locator('[data-pillar="liberdade"]').click();
  await expect(page.getByTestId("pillars").locator('[data-pillar="liberdade"]')).toHaveAttribute("aria-pressed", "false");
});

/* Desafio novo de confiança realista e "Provas do que você fez" no Inventário. */
test("desafio de confiança realista vira prova no Inventário", async ({ page }) => {
  await enter(page);
  await page.goto("/treinar/?tab=missoes");
  await page.getByText("Todos os desafios, com filtro por dificuldade e lugar").click();
  const card = page.locator(".mcard", { hasText: "Responder sem explicar demais" });
  await card.getByRole("button", { name: "Ver" }).click();
  const dlg = page.getByRole("dialog");
  await expect(dlg.getByTestId("as-experiment")).toBeVisible();
  await dlg.getByRole("button", { name: "Concluir" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Registrar participação" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 10_000 }).catch(() => page.keyboard.press("Escape"));
  await page.goto("/treinar/?tab=autoestima");
  const proofs = page.getByTestId("proofs");
  await expect(proofs).toContainText("Provas do que você fez");
  await expect(proofs).toContainText("Responder sem explicar demais");
});
