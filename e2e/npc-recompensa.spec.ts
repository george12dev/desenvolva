import { expect, test, type Page } from "@playwright/test";
import { enter } from "./helpers";

/* Spec: docs/specs/recompensa-npc.md. Receber a recompensa encerra a missão: um botão que fecha, sem "próxima conversa". */
const API = "http://localhost:8787/v1";
const post = (page: Page, path: string, data: object = {}) =>
  page.request.post(API + path, { headers: { Authorization: "Bearer dev-token" }, data }).then(r => expect(r.ok()).toBeTruthy());

test("missão da Nina: receber a recompensa conclui a missão e fecha", async ({ page }) => {
  await enter(page);
  // aceita e cumpre as três tarefas da Nina pela API (o caminho pela tela já tem outros testes)
  await post(page, "/rpg/quests/nina");
  await post(page, "/activities/a1/complete");
  await post(page, "/mindfulness", { practiceId: "m1", plannedSecs: 60, secs: 60 });
  await post(page, "/rpg/thoughts", { monsterId: "holofote", response: "Quase ninguém estava olhando." });
  await page.goto("/mapa/");
  const card = page.getByTestId("guide-card");
  await expect(card).toContainText("Volte para receber");
  await card.getByRole("button", { name: "Falar" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByRole("button", { name: "Receber a recompensa" }).click();
  await expect(dlg).toContainText("Você recebeu");
  await expect(dlg.getByRole("button", { name: /próxima conversa/ })).toHaveCount(0);
  await dlg.getByRole("button", { name: "Concluir missão" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByTestId("guide-card")).not.toContainText("Volte para receber");
  // no diário, a missão aparece concluída
  await expect(page.locator(".quest.st-feito", { hasText: "Instrutora Nina" })).toContainText("Missão concluída");
});
